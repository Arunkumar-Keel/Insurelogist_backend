import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';

interface IUserServiceGrpc {
  getUser(data: { id: string }): Promise<{ id: string; name: string; email: string }>;
}

// interface IOrderServiceGrpc {
//   createOrder(data: { userId: string; items: string[] }): Promise<{ orderId: string; success: boolean }>;
// }

@Injectable()
export class GatewayService implements OnModuleInit {
  private userService: IUserServiceGrpc;
  // private orderService: IOrderServiceGrpc;

  constructor(
    @Inject('USER_SERVICE') private readonly userClient: ClientGrpc,
    // @Inject('ORDER_SERVICE') private readonly orderClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.userService = this.userClient.getService<IUserServiceGrpc>('UserService');
    // this.orderService = this.orderClient.getService<IOrderServiceGrpc>('OrderService');
  }

  getUser(id: string) {
    return this.userService.getUser({ id });
  }

  // createOrder(userId: string, items: string[]) {
  //   return this.orderService.createOrder({ userId, items });
  // }
}
