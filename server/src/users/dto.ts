import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(32, { message: 'Имя не длиннее 32 символов' })
  displayName?: string;
}
