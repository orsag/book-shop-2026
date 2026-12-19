// form-rules.shared.ts
import {
  max,
  maxLength,
  min,
  minLength,
  required,
  SchemaPathTree,
} from '@angular/forms/signals';
import { UpdateProductDto } from '@api';

type DetailKey =
  'bookDetails' | 'gameDetails' | 'gastroDetails' | 'cardDetails';

// UpdateProductDto is a PATCH body (all fields optional); the edit form always
// holds a complete product, so its scalar fields are required in the form model.
type ProductFormFields = Required<Omit<UpdateProductDto, DetailKey>>;

export type UpdateProductDtoFrontend = ProductFormFields &
  Pick<UpdateProductDto, Exclude<DetailKey, 'bookDetails'>> & {
    bookDetails: NonNullable<UpdateProductDto['bookDetails']>;
  };

export type UpdateProductGameDtoFrontend = ProductFormFields &
  Pick<UpdateProductDto, Exclude<DetailKey, 'gameDetails'>> & {
    gameDetails: NonNullable<UpdateProductDto['gameDetails']>;
  };

export function applyCommonProductRules(
  schemaPath: SchemaPathTree<
    UpdateProductDtoFrontend | UpdateProductGameDtoFrontend
  >,
) {
  required(schemaPath.name, {
    message: 'Title is required',
  });
  minLength(schemaPath.name, 3, {
    message: 'Title must be min 3 chars',
  });
  maxLength(schemaPath.name, 50, {
    message: 'Title must be max 50 chars',
  });
  min(schemaPath.availableCount, 0, {
    message: 'Available count must be min 0',
  });
  min(schemaPath.discount, 0, {
    message: 'Discount must be min 0',
  });
  max(schemaPath.discount, 1, {
    message: 'Discount must be max 1',
  });
}
