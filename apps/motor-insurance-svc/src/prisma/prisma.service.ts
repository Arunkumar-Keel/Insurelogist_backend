import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from "@prisma/client-motor";
 
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private static instance: PrismaService;
  // insurerAddon: any;
 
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