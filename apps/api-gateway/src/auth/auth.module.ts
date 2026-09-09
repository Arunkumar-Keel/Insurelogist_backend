import { Global, Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { JwtTokenGuard } from './guards/jwt-auth.guard';

@Global()
@Module({
  imports: [HttpModule],
  providers: [JwtTokenGuard],
  exports: [JwtTokenGuard, HttpModule],
})
export class AuthModule {}
