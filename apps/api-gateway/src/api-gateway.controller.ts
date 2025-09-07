import { Controller, Get, Param, Post, Body } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GatewayService } from './api-gateway.service';

@ApiTags('gateway')
@Controller()
export class GatewayController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Get('users/:id')
  async getUser(@Param('id') id: string) {
    return this.gatewayService.getUser(id);
  }

  // @Post('orders')
  // async createOrder(@Body() body: { userId: string; items: string[] }) {
  //   return this.gatewayService.createOrder(body.userId, body.items);
  // }
}