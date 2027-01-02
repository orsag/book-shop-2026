import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus } from '@book-store-2027/libs';
import { Prisma } from '@prismalib';

type OrderItemDto = {
  productId: string;
  quantity: number;
  price: number;
};

@Injectable()
export class OrderService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createOrderDto: CreateOrderDto) {
    if (!userId) {
      return `Missing userId #${userId} and will stop create method.`;
    }
    // 🛡️ We use a transaction to ensure either everything succeeds or nothing does
    return this.prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const VAT_RATE = 0.05;
      const orderItemsData: OrderItemDto[] = [];

      // Always lock products in the same order, so two orders with the same
      // products can't end up waiting for each other (deadlock)
      const items = [...createOrderDto.items].sort((a, b) =>
        a.productId.localeCompare(b.productId),
      );

      for (const item of items) {
        // 1. DECREASE STOCK: the check is part of the update, so two customers
        // can't both buy the last copy
        const { count } = await tx.product.updateMany({
          where: {
            id: item.productId,
            availableCount: { gte: item.quantity },
          },
          data: { availableCount: { decrement: item.quantity } },
        });

        // 2. Fetch current price directly from DB (never trust frontend prices!)
        const book = await tx.product.findUnique({
          where: { id: item.productId },
        });
        if (!book)
          throw new NotFoundException(`Product ${item.productId} not found`);

        if (count === 0) {
          // Throwing rolls back the stock already taken for previous items
          throw new BadRequestException(
            `Insufficient stock for "${book.name}". Available: ${book.availableCount}`,
          );
        }

        const priceWithVat = book.price * (1 - book.discount) * (1 + VAT_RATE);
        const itemTotal = priceWithVat * item.quantity;

        totalAmount += itemTotal;

        // 3. Prepare the item data
        orderItemsData.push({
          productId: item.productId,
          quantity: item.quantity,
          price: priceWithVat, // Locking the price at the time of purchase
        });
      }

      // 4. Create the order and its items in one relational query
      return tx.order.create({
        data: {
          user: { connect: { id: userId } },
          totalAmount,
          status: 'PENDING',
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: {
            include: { product: true }, // Return book details for the "Thank You" page
          },
        },
      });
    });
  }

  findAll() {
    return this.prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: { include: { product: true } } },
    });

    // Same 404 for "missing" and "not yours", so IDs of other orders don't leak
    if (!order || order.userId !== userId) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  update(userId: string, id: string, updateOrderDto: UpdateOrderDto) {
    console.log(JSON.stringify(updateOrderDto));
    return `This action updates a #${id} order`;
  }

  // Admin: delete an order. PENDING and PAID orders return their items to stock;
  // SHIPPED items have left and CANCELLED ones are already back.
  async remove(id: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.cancelIfActive(tx, id);
      await tx.orderItem.deleteMany({ where: { orderId: id } });
      return tx.order.delete({ where: { id } });
    });
  }

  // Fetch all orders for a specific user with items and book details
  findAllByUser(userId: string) {
    if (!userId) {
      return `Missing userId #${userId} and will stop create method.`;
    }
    return this.prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Cancel a PENDING or PAID order within 14 days and return its items to stock
  async cancel(userId: string, id: string) {
    // Throws 404 if the order doesn't exist or belongs to someone else
    const order = await this.findOne(userId, id);

    // Backend validation for the 14-day cancellation window
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    if (order.createdAt < fourteenDaysAgo) {
      throw new BadRequestException(
        'Orders older than 14 days cannot be cancelled',
      );
    }

    return this.cancelAndRestock(id);
  }

  // Admin: change the status of any order
  async updateStatus(id: string, status: OrderStatus) {
    if (status === OrderStatus.CANCELLED) {
      return this.cancelAndRestock(id);
    }

    // Both are final: CANCELLED items are back in stock, SHIPPED items have left
    const { count } = await this.prisma.order.updateMany({
      where: { id, status: { notIn: ['CANCELLED', 'SHIPPED'] } },
      data: { status },
    });
    const order = await this.prisma.order.findUnique({ where: { id } });

    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (count === 0) {
      throw new ConflictException(
        'A cancelled or shipped order cannot be changed',
      );
    }

    return order;
  }

  // Shared by the customer and admin routes. Callers check permissions first.
  private cancelAndRestock(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const { order, wasActive } = await this.cancelIfActive(tx, id);

      if (!wasActive) {
        throw new ConflictException(
          'Only PENDING or PAID orders can be cancelled',
        );
      }

      return order;
    });
  }

  // Cancels a PENDING or PAID order and restores its stock; leaves others alone.
  // Must run inside a transaction.
  private async cancelIfActive(tx: Prisma.TransactionClient, id: string) {
    // The status check is part of the update, so if two requests arrive
    // at once only one matches and stock is restored only once.
    const { count } = await tx.order.updateMany({
      where: { id, status: { in: ['PENDING', 'PAID'] } },
      data: { status: 'CANCELLED' },
    });

    const order = await tx.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const wasActive = count > 0;
    if (wasActive) {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { availableCount: { increment: item.quantity } },
        });
      }
    }

    return { order, wasActive };
  }
}
