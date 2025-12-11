import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client-insurelogist';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private static instance: PrismaService;
 
  constructor() {
    if (PrismaService.instance) {
      return PrismaService.instance;
    }
    super();
    PrismaService.instance = this;
  }
 
  async onModuleInit() {
    if (!this._isConnected) {
      await this.$connect();
      this._isConnected = true;
      console.log('Prisma connected');
    }
  }
 
  async onModuleDestroy() {
    if (this._isConnected) {
      await this.$disconnect();
      this._isConnected = false;
      console.log('Prisma disconnected');
    }
  }
 
  private _isConnected = false;
}