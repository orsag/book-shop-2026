import 'reflect-metadata';
import { ArgumentMetadata, Type, ValidationPipe } from '@nestjs/common';
import { LoginDto } from './login.dto';
import { RegisterDto } from './register.dto';
import { UpdateFavoritesDto } from './update-favorites.dto';
import { UpdateProfileDto } from './update-profile.dto';
import { UpdateUserDto } from '../../user/dto/update-user.dto';

// Same options as main.ts
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const run = (metatype: Type, value: unknown) =>
  pipe.transform(value, { type: 'body', metatype } as ArgumentMetadata);

describe('auth DTOs', () => {
  const valid = {
    email: 'martin@example.com',
    username: ' Martin ',
    password: 'Pa<ss>Word1',
  };

  it('normalizes the username the same way everywhere', async () => {
    const { username, password } = valid;
    expect((await run(RegisterDto, valid)).username).toBe('martin');
    expect((await run(LoginDto, { username, password })).username).toBe(
      'martin',
    );
    expect((await run(UpdateUserDto, { username })).username).toBe('martin');
  });

  it('never changes the password', async () => {
    expect((await run(RegisterDto, valid)).password).toBe('Pa<ss>Word1');
  });

  it.each([
    ['invalid email', { ...valid, email: 'nope' }],
    ['short username', { ...valid, username: ' ab ' }],
    ['short password', { ...valid, password: '12345' }],
    ['missing password', { ...valid, password: undefined }],
    ['extra isAdmin field', { ...valid, isAdmin: true }],
  ])('register rejects: %s', async (_name, body) => {
    await expect(run(RegisterDto, body)).rejects.toThrow();
  });

  it('accepts valid favorites and profile updates', async () => {
    const favorites = { favorites: ['p1', 'p2'] };
    const profile = { updates: { email: 'a@example.com', theme: 'dark' } };
    await expect(run(UpdateFavoritesDto, favorites)).resolves.toEqual(
      favorites,
    );
    await expect(run(UpdateProfileDto, profile)).resolves.toEqual(profile);
  });

  it.each([
    ['favorites missing', UpdateFavoritesDto, {}],
    ['favorites not a list', UpdateFavoritesDto, { favorites: 'p1' }],
    ['favorites with a number', UpdateFavoritesDto, { favorites: [1] }],
    ['updates missing', UpdateProfileDto, {}],
    ['updates as a list', UpdateProfileDto, { updates: [] }],
    ['invalid email', UpdateProfileDto, { updates: { email: 'nope' } }],
    ['isAdmin in updates', UpdateProfileDto, { updates: { isAdmin: true } }],
  ])('update rejects: %s', async (_name, dto, body) => {
    await expect(run(dto, body)).rejects.toThrow();
  });
});
