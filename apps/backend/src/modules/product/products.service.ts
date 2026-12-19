import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  ProductsControllerFindAllParams,
  CreateProductDtoProductType,
} from '@book-store-2026/libs';
import { Prisma } from '@prismalib';
import { ProductWhereInput } from '@prismalib';
import {
  DEFAULT_MAX_LIMIT,
  DEFAULT_PAGE,
  DEFAULT_TYPE,
} from '@book-store-2026/libs';
import { omit } from 'es-toolkit';

/** Which nested relation holds the type-specific details for each product type. */
const PRODUCT_RELATION_KEY = {
  BOOK: 'bookDetails',
  GAME: 'gameDetails',
  GASTRO: 'gastroDetails',
  GIFT_CARD: 'cardDetails',
} as const satisfies Partial<
  Record<CreateProductDtoProductType, keyof Prisma.ProductCreateInput>
>;

const nestedCreate = <T extends { id?: unknown; productId?: unknown }>(
  details: T,
) => ({ create: omit(details, ['id', 'productId']) });

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  private calculateEffectivePrice(product: {
    price: number;
    discount?: number | null;
  }): number {
    const discountMultiplier = 1 - (product.discount || 0);
    return product.price * discountMultiplier;
  }

  async findAll({
    type = DEFAULT_TYPE,
    page = DEFAULT_PAGE,
    limit = DEFAULT_MAX_LIMIT,
    search,
    category,
    sortBy,
    isDiscounted,
  }: ProductsControllerFindAllParams) {
    const skip = (page - 1) * limit;
    const andConditions: ProductWhereInput | ProductWhereInput[] = [];

    // 1. Search condition
    if (search && search.trim().length > 0) {
      const cleanedSearch = search.trim().toLowerCase();

      // Create a percentage wrap for substring matching (e.g., "frozing" -> "%froz%")
      // We take the first 4 letters of the word to catch the core root of the typo
      const rootWord =
        cleanedSearch.length > 4
          ? cleanedSearch.substring(0, 4)
          : cleanedSearch;
      const percentageSearch = `%${rootWord}%`;

      const fuzzyMatches = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Product" 
        WHERE name ILIKE ${percentageSearch}
      `;

      const matchedIds = fuzzyMatches.map((m) => m.id);

      andConditions.push({
        id: { in: matchedIds },
      });
    }

    if (isDiscounted) {
      andConditions.push({
        OR: [
          {
            discount: {
              gt: 0,
            },
          },
        ],
      });
    }

    // 2. Category filters
    if (category) {
      if (type === 'BOOK') {
        andConditions.push({
          bookDetails: {
            category: { equals: category },
          },
        });
      } else if (type === 'GAME') {
        andConditions.push({
          gameDetails: {
            category: { equals: category },
          },
        });
      } else if (type === 'GASTRO') {
        andConditions.push({
          gastroDetails: {
            category: { equals: category },
          },
        });
      }
    }

    const where: Prisma.ProductWhereInput = {
      productType: type as CreateProductDtoProductType,
      AND: andConditions,
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput[] = [];

    switch (sortBy) {
      case 'price_asc':
        orderBy.push({ price: 'asc' });
        break;
      case 'price_desc':
        orderBy.push({ price: 'desc' });
        break;
    }
    orderBy.push({ id: 'asc' });

    // 3. Execute Parallel Queries
    const [rawProducts, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          bookDetails: type === 'BOOK', // Include if it's a book
          gameDetails: type === 'GAME', // Include if it's a game
          gastroDetails: type === 'GASTRO',
          cardDetails: type === 'GIFT_CARD',
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const dataSorted = [...rawProducts];
    if (sortBy === 'price_asc') {
      dataSorted.sort(
        (a, b) =>
          this.calculateEffectivePrice(a) - this.calculateEffectivePrice(b),
      );
    } else if (sortBy === 'price_desc') {
      dataSorted.sort(
        (a, b) =>
          this.calculateEffectivePrice(b) - this.calculateEffectivePrice(a),
      );
    }

    return {
      data: dataSorted,
      meta: {
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
        hasMore: page < Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, type = 'BOOK') {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        bookDetails: type === 'BOOK',
        gameDetails: type === 'GAME',
        gastroDetails: type === 'GASTRO',
        cardDetails: type === 'GIFT_CARD',
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  getProductsByIds(ids: string[]) {
    return this.prisma.product.findMany({
      where: {
        id: {
          in: ids,
        },
      },
    });
  }

  async update(id: string, updateProduct: UpdateProductDto) {
    const selectedProduct = await this.findOne(id);

    if (!selectedProduct) {
      return `This action updates a #${id} product`;
    }

    const updateData: Prisma.ProductUpdateInput = omit(updateProduct, [
      'bookDetails',
      'cardDetails',
      'gameDetails',
      'gastroDetails',
    ]);

    const relationKey = {
      BOOK: 'bookDetails',
      GAME: 'gameDetails',
      GASTRO: 'gastroDetails',
    } as const;

    const key =
      relationKey[selectedProduct.productType as keyof typeof relationKey];
    const details = key && updateProduct[key];
    if (details) {
      updateData[key] = { update: omit(details, ['id', 'productId']) };
    }

    return this.prisma.product.update({
      where: { id },
      data: updateData,
    });
  }

  async remove(id: string) {
    const orderCount = await this.prisma.orderItem.count({
      where: { productId: id },
    });

    if (orderCount > 0) {
      return {
        success: false,
        message: `Produkt nie je možné vymazať, pretože sa nachádza v ${orderCount} objednávkach.`,
        warning: true,
      };
    }

    const product = await this.prisma.product.findUnique({
      where: { id },
      select: { productType: true },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const detailWhere = { productId: id };

    switch (product.productType) {
      case 'BOOK':
        await this.prisma.book.delete({ where: detailWhere });
        break;
      case 'GAME':
        await this.prisma.game.delete({ where: detailWhere });
        break;
      case 'GASTRO':
        await this.prisma.gastro.delete({ where: detailWhere });
        break;
      case 'GIFT_CARD':
        await this.prisma.giftCard.delete({ where: detailWhere });
        break;
    }
    await this.prisma.product.delete({ where: { id } });

    return {
      success: true,
      message: 'Produkt bol úspešne odstránený.',
    };
  }

  // 1. Helper function to generate an internal alphanumeric SKU matching your format
  private generateInternalSku(): string {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  create(createProductDto: CreateProductDto) {
    const { productType } = createProductDto;

    // id/sku are server-managed: the DTO carries placeholder defaults
    // ('default-id-123', '27Z6SGMY'), so drop them and let Prisma generate the id.
    const createData: Prisma.ProductCreateInput = {
      ...omit(createProductDto, [
        'id',
        'sku',
        'bookDetails',
        'gameDetails',
        'gastroDetails',
        'cardDetails',
      ]),
      sku: this.generateInternalSku(),
    };

    // Nested create for the type-specific details (client ids are ignored).
    const { bookDetails, gameDetails, gastroDetails, cardDetails } =
      createProductDto;
    switch (productType) {
      case 'BOOK':
        if (bookDetails) createData.bookDetails = nestedCreate(bookDetails);
        break;
      case 'GAME':
        if (gameDetails) createData.gameDetails = nestedCreate(gameDetails);
        break;
      case 'GASTRO':
        if (gastroDetails)
          createData.gastroDetails = nestedCreate(gastroDetails);
        break;
      case 'GIFT_CARD':
        if (cardDetails) createData.cardDetails = nestedCreate(cardDetails);
        break;
    }

    const key = PRODUCT_RELATION_KEY[productType];
    return this.prisma.product.create({
      data: createData,
      include: key ? { [key]: true } : undefined,
    });
  }
}
