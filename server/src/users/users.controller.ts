import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUser } from '../common/current-user.decorator';
import { UpdateProfileDto } from './dto';
import { UsersService } from './users.service';

@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  me(@CurrentUser() userId: string) {
    return this.users.profile(userId);
  }

  @Patch()
  update(@CurrentUser() userId: string, @Body() dto: UpdateProfileDto) {
    return this.users.rename(userId, dto.displayName ?? null);
  }
}
