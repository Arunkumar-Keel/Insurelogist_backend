import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';

import { PrismaClient } from '@prisma/client-orchestration';
 
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private static instance: PrismaService;
 
  constructor() {
    if (PrismaService.instance) {
      return PrismaService.instance;
    }
    super({
      log: ['error'],  
    });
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