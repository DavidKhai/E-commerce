import { Body, Controller, Delete, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminUpdateUserDto, ListUsersQuery, LockUserDto, SetRolesDto, UpdateUserDto } from './dto/users.dto';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Ca nhan: GET /api/users/me */
  @Get('users/me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: RequestUser) {
    return this.users.findOne(user.id);
  }

  /** Ca nhan: PATCH /api/users/me */
  @Patch('users/me')
  @UseGuards(JwtAuthGuard)
  updateMe(@CurrentUser() user: RequestUser, @Body() dto: UpdateUserDto) {
    return this.users.updateMe(user.id, dto);
  }

  /** Admin: GET /api/users */
  @Get('users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'STAFF')
  findAll(@Query() query: ListUsersQuery) {
    return this.users.findAll(query);
  }

  /** Admin: GET /api/users/:id */
  @Get('users/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'STAFF')
  findOne(@Param('id') id: string) {
    return this.users.findOne(id);
  }

  /** Admin: PATCH /api/users/:id */
  @Patch('users/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  adminUpdate(@Param('id') id: string, @Body() dto: AdminUpdateUserDto) {
    return this.users.adminUpdate(id, dto);
  }

  /** Admin: PATCH /api/users/:id/lock */
  @Patch('users/:id/lock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  setLocked(
    @Param('id') id: string,
    @Body() dto: LockUserDto,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.users.setLocked(id, dto.locked, actor.id, actor.roles);
  }

  /** Admin: PATCH /api/users/:id/roles */
  @Patch('users/:id/roles')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  setRoles(@Param('id') id: string, @Body() dto: SetRolesDto, @CurrentUser() actor: RequestUser) {
    return this.users.setRoles(id, dto.roles, actor.id);
  }

  /** Admin: DELETE /api/users/:id */
  @Delete('users/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.users.remove(id, actor.id);
  }
}
