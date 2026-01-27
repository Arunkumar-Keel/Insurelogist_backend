import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';

@Global()  
@Module({
  providers: [
    PrismaService,
    {
      provide: RepositoryService,
      useFactory: (prisma: PrismaService) => {
        return new RepositoryService(prisma);
      },
      inject: [PrismaService],
    },
  ],
  exports: [PrismaService, RepositoryService],  
})
export class PrismaModule {}