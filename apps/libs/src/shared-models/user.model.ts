import { CreateUserDetailDto, CreateUserDto } from '@api';

export interface User extends Omit<CreateUserDto, 'password'> {
  id: string;
  lastLogin: Date;
  cartItems: string[];
}

// Define the shape of your JWT payload
export interface RequestWithUser {
  user: {
    userId: string;
    username: string;
    isAdmin: boolean;
  };
}

export type UpdateUserDtoSmall = Required<
  Omit<
    CreateUserDto,
    'password' | 'isAdmin' | 'favorites' | 'cartItems' | 'avatarUrl'
  >
>;

export type UserDetailSmall = Required<
  Omit<
    CreateUserDetailDto,
    | 'id'
    | 'userId'
    | 'createdAt'
    | 'updatedAt'
    | 'stateProvince'
    | 'isPremium'
    | 'membershipStart'
    | 'membershipEnd'
    | 'lastActiveAt'
  >
>;

export interface PremiumStatus {
  isPremium: boolean;
  membershipStart: Date | null;
  membershipEnd: Date | null;
}
