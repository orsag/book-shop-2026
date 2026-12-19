import { Hono, Context } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HonoEnv } from '../guards/types';
import { adminMiddleware } from '../guards/admin.middleware';
import { jwtAuthMiddleware } from '../guards/auth.middleware';
import { DEFAULT_MAX_LIMIT, DEFAULT_PAGE, DEFAULT_TYPE } from '@store/libs';
import { rateLimiter } from 'hono-rate-limiter';
import { securityLogger } from '../guards/logger.middleware';
import {
  eq,
  asc,
  desc,
  count,
  inArray,
  gt,
  and,
  ilike,
  sql,
} from 'drizzle-orm';
import { db } from '../db';
import {
  product,
  book,
  game,
  gastro,
  giftCard,
  orderItem,
} from '../../drizzle/schema';
import { HTTPException } from 'hono/http-exception';
import { omit } from 'es-toolkit';

const productApp = new Hono<HonoEnv>();

const adminLimiter = rateLimiter({
  windowMs: 60 * 1000,
  limit: 5,
  // Use the UserID if they are logged in, otherwise fallback to IP
  keyGenerator: (c: Context<HonoEnv>) => {
    const user = c.get('user');
    return user ? user.userId : c.req.header('x-forwarded-for') || '127.0.0.1';
  },
  handler: (c) => {
    securityLogger.warn(
      {
        event: 'ADMIN_RATE_LIMIT',
        path: c.req.path,
      },
      'Admin rate limit triggered',
    );
    return c.json({ error: 'Too many admin requests' }, 429);
  },
});

// Helper to generate a unique internal SKU
const generateInternalSku = (): string => {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return Array.from({ length: 8 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length)),
  ).join('');
};

// --- VALIDATION SCHEMAS ---
const findAllQuerySchema = z.object({
  type: z
    .enum(['BOOK', 'GAME', 'GASTRO', 'GIFT_CARD'] as const)
    .default(DEFAULT_TYPE as any),
  page: z.string().transform(Number).default(DEFAULT_PAGE),
  limit: z.string().transform(Number).default(DEFAULT_MAX_LIMIT),
  isDiscounted: z
    .string()
    .transform((val) => val === 'true')
    .default(false),
  search: z.string().optional(),
  category: z.string().optional(),
  sortBy: z.enum(['price_asc', 'price_desc']).optional(),
});

const getIdsBodySchema = z.object({
  ids: z.array(z.string()),
});

// --- REQUEST BODY TYPES (derived from the Drizzle schema) ---
// `id`, `sku`, `productId` and timestamps are always set by the server.
type ProductInsert = typeof product.$inferInsert;
type ServerManaged = 'id' | 'sku' | 'createdAt' | 'updatedAt';
type DetailsInput<T> = Omit<T, 'id' | 'productId'> & {
  id?: string;
  productId?: string;
};

type CreateProductBody = Omit<ProductInsert, ServerManaged> & {
  bookDetails?: DetailsInput<typeof book.$inferInsert>;
  gameDetails?: DetailsInput<typeof game.$inferInsert>;
  gastroDetails?: DetailsInput<typeof gastro.$inferInsert>;
  cardDetails?: DetailsInput<typeof giftCard.$inferInsert>;
};

type UpdateProductBody = Partial<Omit<ProductInsert, ServerManaged>> & {
  bookDetails?: Partial<DetailsInput<typeof book.$inferInsert>>;
  gameDetails?: Partial<DetailsInput<typeof game.$inferInsert>>;
  gastroDetails?: Partial<DetailsInput<typeof gastro.$inferInsert>>;
  cardDetails?: Partial<DetailsInput<typeof giftCard.$inferInsert>>;
};

// --- HELPERS ---
const DETAIL_KEYS = [
  'bookDetails',
  'gameDetails',
  'gastroDetails',
  'cardDetails',
] as const;

/** Drop client-sent ids from a details object; the server owns id/productId. */
const stripIds = <T extends { id?: unknown; productId?: unknown }>(
  details: T,
) => omit(details, ['id', 'productId']);

const hasFields = (obj: object) => Object.keys(obj).length > 0;

type DetailRows = {
  Book?: typeof book.$inferSelect | null;
  Game?: typeof game.$inferSelect | null;
  Gastro?: typeof gastro.$inferSelect | null;
  GiftCard?: typeof giftCard.$inferSelect | null;
};

/**
 * Prisma-style response: the product row plus its joined details under
 * bookDetails / gameDetails / gastroDetails / cardDetails. Built in one
 * expression so TypeScript infers the shape - no `as any` needed.
 */
const withDetails = <P extends { productType: string }>(
  productRow: P,
  { Book, Game, Gastro, GiftCard }: DetailRows,
) => ({
  ...productRow,
  ...(productRow.productType === 'BOOK' && Book && { bookDetails: Book }),
  ...(productRow.productType === 'GAME' && Game && { gameDetails: Game }),
  ...(productRow.productType === 'GASTRO' &&
    Gastro && { gastroDetails: Gastro }),
  ...(productRow.productType === 'GIFT_CARD' &&
    GiftCard && { cardDetails: GiftCard }),
});

// --- ROUTES ---

// 1. GET ALL PRODUCTS (with query parameters, pagination, and fuzzy search)
productApp.get('/', zValidator('query', findAllQuerySchema), async (c) => {
  const { type, page, limit, isDiscounted, search, category, sortBy } =
    c.req.valid('query');
  const offset = (page - 1) * limit;

  // 1. Handle Sorting
  const order =
    sortBy === 'price_asc'
      ? asc(product.price)
      : sortBy === 'price_desc'
        ? desc(product.price)
        : asc(product.id);

  // 1. Prepare base filters array dynamically
  const filters = [eq(product.productType, type)];

  if (search && search.trim().length > 0) {
    filters.push(ilike(product.name, `%${search}%`));
  }
  if (isDiscounted) {
    filters.push(gt(product.discount, 0));
  }

  if (category) {
    if (type === 'BOOK') {
      filters.push(eq(book.category, category));
    } else if (type === 'GAME') {
      filters.push(eq(game.category, category));
    } else if (type === 'GASTRO') {
      filters.push(eq(gastro.category, category));
    }
  }

  // 2. Fetch data & total count in ONE query using a window function
  const rawResults = await db
    .select({
      Product: product,
      Book: book,
      Game: game,
      Gastro: gastro,
      // This calculates the count matching the where clause BEFORE limit/offset is applied
      totalCount: sql<number>`count(*) over()`.mapWith(Number),
    })
    .from(product)
    .leftJoin(book, eq(product.id, book.productId))
    .leftJoin(game, eq(product.id, game.productId))
    .leftJoin(gastro, eq(product.id, gastro.productId))
    .where(and(...filters))
    .limit(limit)
    .offset(offset)
    .orderBy(order, asc(product.id));

  // 3. Extract the total count from the first returned row (if any results exist)
  const total = rawResults[0]?.totalCount ?? 0;

  // 4. Format the final JSON output
  const formattedData = rawResults.map((row) => withDetails(row.Product, row));

  return c.json({
    data: formattedData,
    meta: {
      total,
      page,
      lastPage: Math.ceil(total / limit),
      hasMore: page < Math.ceil(total / limit),
    },
  });
});

// 2. GET SINGLE PRODUCT
productApp.get('/:id', async (c) => {
  const id = c.req.param('id');

  // Query product and all possible relation tables in one single JOIN query
  const [row] = await db
    .select({
      Product: product,
      Book: book,
      Game: game,
      Gastro: gastro,
      GiftCard: giftCard,
    })
    .from(product)
    .leftJoin(book, eq(product.id, book.productId))
    .leftJoin(game, eq(product.id, game.productId))
    .leftJoin(gastro, eq(product.id, gastro.productId))
    .leftJoin(giftCard, eq(product.id, giftCard.productId))
    .where(eq(product.id, id))
    .limit(1);

  // If the product doesn't exist, return 404
  if (!row || !row.Product) {
    return c.json({ error: 'Product not found' }, 404);
  }

  // Flatten the response so it looks exactly like the Prisma object structure
  return c.json(withDetails(row.Product, row));
});

// 3. POST /LIST (Get many products by ID array)
productApp.post('/list', zValidator('json', getIdsBodySchema), async (c) => {
  const { ids } = c.req.valid('json');

  if (!ids || ids.length === 0) {
    return c.json([]);
  }

  // Fetch all matching products in a single batch query
  const products = await db
    .select()
    .from(product)
    .where(inArray(product.id, ids));

  return c.json(products);
});

// 4. CREATE PRODUCT (Admin Route)
productApp.post(
  '/',
  jwtAuthMiddleware,
  adminMiddleware,
  adminLimiter,
  async (c) => {
    const body = await c.req.json<CreateProductBody>();
    const { productType } = body;
    const productData = omit(body, DETAIL_KEYS);

    const result = await db.transaction(async (tx) => {
      // 1. Create parent Product. Client data first, so it can never
      //    override the server-generated id/sku/updatedAt.
      const [newProduct] = await tx
        .insert(product)
        .values({
          ...productData,
          id: crypto.randomUUID(),
          sku: generateInternalSku(),
          updatedAt: new Date().toISOString(),
        })
        .returning();

      const detailRow = <T extends { id?: unknown; productId?: unknown }>(
        details: T,
      ) => ({
        ...stripIds(details),
        id: crypto.randomUUID(),
        productId: newProduct.id,
      });

      // 2. Create the type-specific details
      switch (productType) {
        case 'BOOK': {
          const [bookDetails] = body.bookDetails
            ? await tx
                .insert(book)
                .values(detailRow(body.bookDetails))
                .returning()
            : [null];
          return { ...newProduct, bookDetails };
        }
        case 'GAME': {
          const [gameDetails] = body.gameDetails
            ? await tx
                .insert(game)
                .values(detailRow(body.gameDetails))
                .returning()
            : [null];
          return { ...newProduct, gameDetails };
        }
        case 'GASTRO': {
          const [gastroDetails] = body.gastroDetails
            ? await tx
                .insert(gastro)
                .values(detailRow(body.gastroDetails))
                .returning()
            : [null];
          return { ...newProduct, gastroDetails };
        }
        case 'GIFT_CARD': {
          const [cardDetails] = body.cardDetails
            ? await tx
                .insert(giftCard)
                .values(detailRow(body.cardDetails))
                .returning()
            : [null];
          return { ...newProduct, cardDetails };
        }
        default:
          return newProduct;
      }
    });

    return c.json(result, 201);
  },
);

// 5. UPDATE PRODUCT (Admin Route)
productApp.patch(
  '/:id',
  jwtAuthMiddleware,
  adminMiddleware,
  adminLimiter,
  async (c) => {
    const id = c.req.param('id');
    const updateProductDto = await c.req.json<UpdateProductBody>();

    if (!id) {
      throw new HTTPException(400, { message: 'Invalid product ID' });
    }

    // 1. Fetch the product to determine its type
    const [selectedProduct] = await db
      .select()
      .from(product)
      .where(eq(product.id, id))
      .limit(1);

    if (!selectedProduct) {
      return c.json({ error: `Product with ID ${id} not found` }, 404);
    }

    const productUpdate = omit(updateProductDto, DETAIL_KEYS);
    const { bookDetails, gameDetails, gastroDetails, cardDetails } =
      updateProductDto;

    // 2. Perform updates atomically inside a transaction
    const updatedProduct = await db.transaction(async (tx) => {
      let parentProduct = selectedProduct;

      // A. Update parent Product table if fields are provided
      if (hasFields(productUpdate)) {
        const [updated] = await tx
          .update(product)
          .set({
            ...productUpdate,
            updatedAt: new Date().toISOString(), // Always update timestamp
          })
          .where(eq(product.id, id))
          .returning();

        parentProduct = updated;
      }

      // B. Update the details matching the stored product type
      //    (Drizzle throws on an empty .set(), hence the hasFields checks)
      switch (selectedProduct.productType) {
        case 'BOOK': {
          const data = bookDetails && stripIds(bookDetails);
          if (data && hasFields(data))
            await tx.update(book).set(data).where(eq(book.productId, id));
          break;
        }
        case 'GAME': {
          const data = gameDetails && stripIds(gameDetails);
          if (data && hasFields(data))
            await tx.update(game).set(data).where(eq(game.productId, id));
          break;
        }
        case 'GASTRO': {
          const data = gastroDetails && stripIds(gastroDetails);
          if (data && hasFields(data))
            await tx.update(gastro).set(data).where(eq(gastro.productId, id));
          break;
        }
        case 'GIFT_CARD': {
          const data = cardDetails && stripIds(cardDetails);
          if (data && hasFields(data))
            await tx
              .update(giftCard)
              .set(data)
              .where(eq(giftCard.productId, id));
          break;
        }
      }

      return parentProduct;
    });

    return c.json(updatedProduct);
  },
);

// 6. DELETE PRODUCT (Admin Route with constraints check)
productApp.delete('/:id', jwtAuthMiddleware, adminMiddleware, async (c) => {
  const id = c.req.param('id');

  // WebStorm type safety check
  if (!id) {
    throw new HTTPException(400, { message: 'Invalid product ID' });
  }

  // 1. Check if the product is in any orders
  const [orderCountResult] = await db
    .select({ count: count() })
    .from(orderItem)
    .where(eq(orderItem.productId, id));

  const orderCount = orderCountResult?.count ?? 0;

  if (orderCount > 0) {
    return c.json(
      {
        success: false,
        message: `Produkt nie je možné vymazať, pretože sa nachádza v ${orderCount} objednávkach.`,
        warning: true,
      },
      400,
    );
  }

  // 2. Safely remove sub-table details and parent product in a transaction
  await db.transaction(async (tx) => {
    // Delete from child tables first to avoid foreign key constraint violations
    await tx.delete(book).where(eq(book.productId, id));
    await tx.delete(game).where(eq(game.productId, id));
    await tx.delete(gastro).where(eq(gastro.productId, id));
    await tx.delete(giftCard).where(eq(giftCard.productId, id));

    // Finally, delete the parent product
    await tx.delete(product).where(eq(product.id, id));
  });

  return c.json({
    success: true,
    message: 'Produkt bol úspešne odstránený.',
  });
});

export default productApp;
