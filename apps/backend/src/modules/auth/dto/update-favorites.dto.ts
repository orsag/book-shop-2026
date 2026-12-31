import { IsArray, IsString } from 'class-validator';

export class UpdateFavoritesDto {
  @IsArray()
  @IsString({ each: true })
  favorites!: string[];
}
