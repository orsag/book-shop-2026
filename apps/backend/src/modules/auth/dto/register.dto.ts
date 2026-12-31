import { IsEmail, IsString, MinLength } from 'class-validator';
import { NormalizeUsername } from '../../../decorators/normalize-username.decorator';

// Same rules as CreateUserDto
export class RegisterDto {
  @IsEmail()
  email!: string;

  @NormalizeUsername()
  @IsString()
  @MinLength(3)
  username!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}
