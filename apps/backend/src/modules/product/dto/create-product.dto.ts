import { CreateProductDtoProductType } from '@book-store-2026/libs';
import {
  IsString,
  IsNumber,
  IsBoolean,
  IsIn,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class BookDto {
  @IsString()
  id!: string;
  @IsString()
  productId!: string;
  @IsString()
  author!: string;
  @IsString()
  isbn!: string;
  @IsString()
  publisher!: string;
  @IsNumber()
  pageCount!: number;
  @IsString()
  bookFormat!: string;
  @IsString()
  category!: string;
  @IsString()
  binding!: string;
  @IsString()
  publishedDate!: string;
  @IsOptional()
  @IsBoolean()
  audioBook!: boolean;
  @IsOptional()
  @IsNumber()
  audioLength!: number;
  @IsOptional()
  @IsString()
  audioLanguage?: string;
}

export class GameDto {
  @IsString()
  id!: string;
  @IsString()
  productId!: string;
  @IsString()
  category!: string;
  @IsString()
  brand!: string;
  @IsNumber()
  playersMin!: number;
  @IsNumber()
  playersMax!: number;
  @IsNumber()
  playTimeMinutes!: number;
  @IsString()
  producer!: string;
}

export class GastroDto {
  @IsString()
  id!: string;
  @IsString()
  productId!: string;
  @IsString()
  producer!: string;
  @IsString()
  category!: string;
  @IsString()
  brand!: string;
  @IsString()
  binding!: string;
  @IsNumber()
  edition!: number;
  @IsNumber()
  weight!: number;
}

export class GiftCardDto {
  @IsString()
  id!: string;
  @IsString()
  productId!: string;
  @IsNumber()
  price!: number;
  @IsString()
  priceCurrency!: string;
}

/**
 * Request body for POST /products.
 * Server-managed fields (id, sku, createdAt, updatedAt) are not accepted here;
 * they appear on the response type ProductDto (product.dto.ts).
 */
export class CreateProductDto {
  @IsString()
  name!: string;
  @IsString()
  alternativeHeadline!: string;
  @IsString()
  description!: string;
  @IsNumber()
  price!: number;
  @IsNumber()
  @Min(0)
  @Max(1)
  discount!: number;
  @IsNumber()
  availableCount!: number;
  // Derived from availableCount when omitted (see ProductsService.create)
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
  @IsString()
  product_quality!: string;
  @IsOptional()
  @IsString()
  coverUrl?: string;
  @IsString()
  @IsIn(['BOOK', 'GAME', 'GASTRO', 'GIFT_CARD'], {
    message: 'category must be one of: BOOK, GAME, GASTRO, GIFT_CARD',
  })
  productType!: CreateProductDtoProductType;

  @IsOptional()
  @ValidateNested()
  @Type(() => BookDto)
  bookDetails?: BookDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => GameDto)
  gameDetails?: GameDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => GastroDto)
  gastroDetails?: GastroDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => GiftCardDto)
  cardDetails?: GiftCardDto | null;
}
