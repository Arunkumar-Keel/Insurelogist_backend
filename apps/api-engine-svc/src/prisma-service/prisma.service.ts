import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client-api-engine';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private _isConnected = false;
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super();
  }

  async onModuleInit() {
    if (!this._isConnected) {
      await this.$connect();
      this._isConnected = true;
      this.logger.log('Prisma connected');
    }
  }

  async onModuleDestroy() {
    if (this._isConnected) {
      await this.$disconnect();
      this._isConnected = false;
      this.logger.log('Prisma disconnected');
    }
  }
}
