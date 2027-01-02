import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus } from '@book-store-2027/libs';

describe('OrderService', () => {
  let service: OrderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OrderService],
    }).compile();

    service = module.get<OrderService>(OrderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('ownership and cancellation', () => {
    const order = {
      id: 'o1',
      userId: 'owner',
      createdAt: new Date(),
      items: [
        { productId: 'p1', quantity: 2 },
        { productId: 'p2', quantity: 1 },
      ],
    };
    const prisma = {
      order: {
        findUnique: vi.fn(),
        updateMany: vi.fn(),
        delete: vi.fn(),
      },
      orderItem: { deleteMany: vi.fn() },
      product: { update: vi.fn() },
      $transaction: vi.fn(),
    };
    const orders = new OrderService(prisma as unknown as PrismaService);

    beforeEach(() => {
      vi.resetAllMocks();
      prisma.$transaction.mockImplementation((fn) => fn(prisma));
      prisma.order.findUnique.mockResolvedValue(order);
      prisma.order.updateMany.mockResolvedValue({ count: 1 });
    });

    it('findOne returns the order to its owner', async () => {
      await expect(orders.findOne('owner', 'o1')).resolves.toEqual(order);
    });

    it('findOne returns 404 to another user', async () => {
      await expect(orders.findOne('stranger', 'o1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('findOne returns 404 for a missing order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(orders.findOne('owner', 'o1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('cancel only matches PENDING or PAID and restores stock', async () => {
      await expect(orders.cancel('owner', 'o1')).resolves.toEqual(order);

      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'o1',
          status: { in: ['PENDING', 'PAID'] },
        },
        data: { status: 'CANCELLED' },
      });
      expect(prisma.product.update.mock.calls).toEqual([
        [{ where: { id: 'p1' }, data: { availableCount: { increment: 2 } } }],
        [{ where: { id: 'p2' }, data: { availableCount: { increment: 1 } } }],
      ]);
    });

    it('cancel returns 409 and keeps stock when the status does not match', async () => {
      prisma.order.updateMany.mockResolvedValue({ count: 0 });
      await expect(orders.cancel('owner', 'o1')).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.product.update).not.toHaveBeenCalled();
    });

    it('cancel rejects orders older than 14 days', async () => {
      const createdAt = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
      prisma.order.findUnique.mockResolvedValue({ ...order, createdAt });
      await expect(orders.cancel('owner', 'o1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
    });

    it('cancel by another user returns 404 and changes nothing', async () => {
      await expect(orders.cancel('stranger', 'o1')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
      expect(prisma.product.update).not.toHaveBeenCalled();
    });

    it('remove restores stock of an active order, then deletes it', async () => {
      await orders.remove('o1');
      expect(prisma.product.update).toHaveBeenCalledTimes(2);
      expect(prisma.orderItem.deleteMany).toHaveBeenCalledWith({
        where: { orderId: 'o1' },
      });
      expect(prisma.order.delete).toHaveBeenCalledWith({ where: { id: 'o1' } });
    });

    it('remove deletes a shipped or cancelled order without restocking', async () => {
      prisma.order.updateMany.mockResolvedValue({ count: 0 });
      await orders.remove('o1');
      expect(prisma.product.update).not.toHaveBeenCalled();
      expect(prisma.order.delete).toHaveBeenCalled();
    });

    it('remove returns 404 for a missing order', async () => {
      prisma.order.updateMany.mockResolvedValue({ count: 0 });
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(orders.remove('o1')).rejects.toThrow(NotFoundException);
      expect(prisma.order.delete).not.toHaveBeenCalled();
    });

    it('updateStatus to CANCELLED restores stock', async () => {
      await orders.updateStatus('o1', OrderStatus.CANCELLED);
      expect(prisma.product.update).toHaveBeenCalledTimes(2);
    });

    it('updateStatus to another status leaves stock alone', async () => {
      await orders.updateStatus('o1', OrderStatus.PAID);
      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: { id: 'o1', status: { notIn: ['CANCELLED', 'SHIPPED'] } },
        data: { status: 'PAID' },
      });
      expect(prisma.product.update).not.toHaveBeenCalled();
    });

    it.each([OrderStatus.PAID, OrderStatus.CANCELLED])(
      'updateStatus to %s returns 409 for a cancelled or shipped order',
      async (status) => {
        prisma.order.updateMany.mockResolvedValue({ count: 0 });
        await expect(orders.updateStatus('o1', status)).rejects.toThrow(
          ConflictException,
        );
        expect(prisma.product.update).not.toHaveBeenCalled();
      },
    );

    it.each([OrderStatus.PAID, OrderStatus.CANCELLED])(
      'updateStatus to %s returns 404 for a missing order',
      async (status) => {
        prisma.order.updateMany.mockResolvedValue({ count: 0 });
        prisma.order.findUnique.mockResolvedValue(null);
        await expect(orders.updateStatus('o1', status)).rejects.toThrow(
          NotFoundException,
        );
      },
    );
  });

  describe('create', () => {
    const tx = {
      product: { updateMany: vi.fn(), findUnique: vi.fn() },
      order: { create: vi.fn() },
    };
    const orders = new OrderService({
      $transaction: (fn: (client: typeof tx) => unknown) => fn(tx),
    } as unknown as PrismaService);
    const dto = { items: [{ productId: 'p1', quantity: 2 }] };

    beforeEach(() => {
      vi.resetAllMocks();
      tx.product.updateMany.mockResolvedValue({ count: 1 });
      tx.product.findUnique.mockResolvedValue({
        name: 'Book',
        price: 10,
        discount: 0.5,
        availableCount: 1,
      });
    });

    it('takes stock only if enough is available', async () => {
      await orders.create('owner', dto);
      expect(tx.product.updateMany).toHaveBeenCalledWith({
        where: { id: 'p1', availableCount: { gte: 2 } },
        data: { availableCount: { decrement: 2 } },
      });
      const { data } = tx.order.create.mock.calls[0][0];
      expect(data.totalAmount).toBeCloseTo(10.5); // 10 * 0.5 * 1.05 VAT * 2
    });

    it('returns 400 and creates no order when stock is too low', async () => {
      tx.product.updateMany.mockResolvedValue({ count: 0 });
      await expect(orders.create('owner', dto)).rejects.toThrow(
        BadRequestException,
      );
      expect(tx.order.create).not.toHaveBeenCalled();
    });

    it('returns 404 for a missing product', async () => {
      tx.product.updateMany.mockResolvedValue({ count: 0 });
      tx.product.findUnique.mockResolvedValue(null);
      await expect(orders.create('owner', dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
