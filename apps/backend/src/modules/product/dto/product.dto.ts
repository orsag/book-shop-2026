import { CreateProductDto } from './create-product.dto';

/**
 * Response type: a product as returned by the API.
 * Everything from the create request plus the server-managed fields.
 * Used only for the OpenAPI spec (@ApiOkResponse), never for validation.
 */
export class ProductDto extends CreateProductDto {
  id!: string;
  sku!: string;
  declare isAvailable: boolean;
  createdAt!: string;
  updatedAt!: string;
}
