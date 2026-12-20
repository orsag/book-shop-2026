import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';
import {
  DEFAULT_EMAIL,
  DEFAULT_AVATAR,
  DEFAULT_TEST_EMAIL,
} from './creator.constants';
import type { Prisma } from './generated/prisma/client';

const username = `${process.env['USERNAME']}`;
const rawPassword = `${process.env['PASSWORD']}`;
const testUserName = `${process.env['TEST_NAME']}`;
const testUserPassword = `${process.env['TEST_PASSWORD']}`;

export async function createAdmin(): Promise<Prisma.UserCreateInput> {
  // Hashes dynamically without top-level await!
  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  return {
    username: username,
    email: DEFAULT_EMAIL,
    password: hashedPassword,
    isAdmin: true,
    phoneNumber: '+421900000000',
    avatarUrl: DEFAULT_AVATAR,
    theme: 'light',
    favorites: [],
    cartItems: [],
  };
}

export async function createTestUser(): Promise<Prisma.UserCreateInput> {
  // Hashes dynamically without top-level await!
  const hashedPassword = await bcrypt.hash(testUserPassword, 10);

  return {
    username: testUserName,
    email: DEFAULT_TEST_EMAIL,
    password: hashedPassword,
    isAdmin: true,
    phoneNumber: '+421900123456',
    avatarUrl: DEFAULT_AVATAR,
    theme: 'light',
    favorites: [],
    cartItems: [],
  };
}

export function createUserDetail(userId: string) {
  return {
    userId: userId,
    isPremium: true,
    membershipStart: faker.date.past({ years: 1 }),
    membershipEnd: faker.date.future({ years: 1 }),
    displayName: faker.person.fullName(),
    addressLine1: faker.location.streetAddress(),
    city: faker.location.city(),
    countryCode: 'SK',
    avatarUrl: faker.image.avatar(),
    bio: faker.person.bio(),
    iban: faker.finance.iban(),
    dateOfBirth: faker.date.birthdate(),
    lastActiveAt: faker.date.past({ years: 1 }),
  };
}
