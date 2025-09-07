import { Module } from '@nestjs/common';
import { UsersController } from './user-svc.controller';
import { UsersService } from './user-svc.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService],
})
export class AppModule {}
