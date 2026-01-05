import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private isConnected = false;

  onModuleInit() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || '127.0.0.1',
      port: Number(process.env.REDIS_PORT) || 6379,
      retryStrategy: () => null, 
    });

    this.client.on('connect', () => {
      this.isConnected = true;
      this.logger.log('Redis connected');
    });

    this.client.on('error', (err) => {
      this.isConnected = false;
      this.logger.error('Redis connection failed', err.message);
    });
  }

  async set(key: string, value: string, ttl?: number) {
    if (!this.isConnected) return;
    ttl ? await this.client.set(key, value, 'EX', ttl) : await this.client.set(key, value);
  }

  async get(key: string) {
    if (!this.isConnected) return null;
    return this.client.get(key);
  }

  async del(key: string) {
    if (!this.isConnected) return;
    return this.client.del(key);
  }

  onModuleDestroy() {
    this.client?.quit();
  }
}
