import { Module } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { EmailModule } from '@app/shared/email/email.module';
import { PrismaModule } from '../prisma-service/prisma.module';

@Module({
  imports: [EmailModule, PrismaModule],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
