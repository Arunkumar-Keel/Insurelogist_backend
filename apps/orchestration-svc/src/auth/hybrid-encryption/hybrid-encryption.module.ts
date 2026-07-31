import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';
import { GrpcValidationModule } from '@app/shared/grpc/validation/grpc-validation.module';
import { CryptoKeyService } from './services/crypto-key.service';
import { EncryptionService } from './services/encryption.service';
import { HybridAuthService  } from './services/hybrid-auth.service';
import { TransformerModule } from '@app/shared/data-transformers/transforms.module';
import { CryptoTransformService } from '@app/shared/data-transformers/crypto-transform.service';
import { JwtModule } from '@nestjs/jwt';
import { RedisModule } from '@app/shared/redis/redis.module';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    GrpcValidationModule,
    forwardRef(() => TransformerModule),
    JwtModule.register({}),
    RedisModule,
    AuditModule
  ],
  providers: [
    CryptoKeyService,
    EncryptionService,
    HybridAuthService,
    CryptoTransformService
  ],
  exports: [
    CryptoKeyService,
    EncryptionService,
    HybridAuthService,
    CryptoTransformService
  ],
})
export class HybridEncryptionModule  {}