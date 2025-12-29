import { Module } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { VerificationController } from './verification.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { RedisModule } from '@app/shared/redis/redis.module';
import { EmailModule } from '@app/shared/email/email.module';

@Module({
  imports: [RedisModule,EmailModule],
  controllers: [VerificationController],
  providers: [VerificationService,PrismaService],
})
export class VerificationModule {}
