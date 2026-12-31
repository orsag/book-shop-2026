import { IsString } from 'class-validator';
import { NormalizeUsername } from '../../../decorators/normalize-username.decorator';

export class LoginDto {
  @NormalizeUsername()
  @IsString()
  username!: string;

  @IsString()
  password!: string;
}
