import { Transform } from 'class-transformer';

/**
 * Trims and lowercases a username before validation, so "Martin" and "martin"
 * are the same account. Use it on every DTO that accepts a username.
 */
export const NormalizeUsername = () =>
  Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
