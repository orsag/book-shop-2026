import { Type } from 'class-transformer';
import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

// Only these fields can be changed here; anything else (e.g. isAdmin) is rejected
export class ProfileUpdatesDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  theme?: string;
}

export class UpdateProfileDto {
  // Nested objects are only validated with both ValidateNested and Type
  @IsObject()
  @ValidateNested()
  @Type(() => ProfileUpdatesDto)
  updates!: ProfileUpdatesDto;
}
