import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseEnumPipe,
  Request as Req,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OrderStatus, type RequestWithUser } from '@book-store-2026/libs';
import { AdminGuard } from '../../guards/admin.guard';
import { UserOwnershipGuard } from '../../guards/user-ownership.guard';

@Controller('order')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  create(@Req() req: RequestWithUser, @Body() createOrderDto: CreateOrderDto) {
    const userId = req.user?.userId;
    return this.orderService.create(userId, createOrderDto);
  }

  @Get('all')
  @UseGuards(AdminGuard)
  findAllGlobal() {
    return this.orderService.findAll(); // Assuming this returns everything
  }

  @Get(':id')
  findOne(@Req() req: RequestWithUser, @Param('id') id: string) {
    return this.orderService.findOne(req.user.userId, id);
  }

  @Patch(':id')
  update(
    @Req() req: RequestWithUser,
    @Param('id') id: string,
    @Body() updateOrderDto: UpdateOrderDto,
  ) {
    return this.orderService.update(req.user.userId, id, updateOrderDto);
  }

  // 2. Administration: Generic status update
  @Patch(':id/status')
  @UseGuards(AdminGuard)
  updateStatus(
    @Param('id') id: string,
    @Body('status', new ParseEnumPipe(OrderStatus)) status: OrderStatus,
  ) {
    return this.orderService.updateStatus(id, status);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) {
    return this.orderService.remove(id);
  }

  @Get('user/:userId')
  @UseGuards(UserOwnershipGuard)
  findAllByUser(@Param('userId') userId: string) {
    return this.orderService.findAllByUser(userId);
  }

  @Patch(':id/cancel')
  cancelOrder(@Req() req: RequestWithUser, @Param('id') id: string) {
    return this.orderService.cancel(req.user.userId, id);
  }
}
