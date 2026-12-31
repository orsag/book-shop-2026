import { Test, TestingModule } from '@nestjs/testing';
import { UserDetailService } from './user-detail.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UserDetailService', () => {
  let service: UserDetailService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserDetailService],
    }).compile();

    service = module.get<UserDetailService>(UserDetailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('create ignores userId and premium fields from the body', async () => {
    const create = vi.fn();
    const prisma = { userDetail: { create } } as unknown as PrismaService;

    await new UserDetailService(prisma).create('token-user', {
      userId: 'other-user',
      addressLine1: 'Street 1',
      city: 'Bratislava',
      countryCode: 'SK',
      isPremium: true,
      membershipStart: new Date(),
      membershipEnd: new Date(),
    });

    const { data } = create.mock.calls[0][0];
    expect(data).toMatchObject({ userId: 'token-user', city: 'Bratislava' });
    expect(data).not.toHaveProperty('isPremium');
    expect(data).not.toHaveProperty('membershipStart');
    expect(data).not.toHaveProperty('membershipEnd');
  });
});
