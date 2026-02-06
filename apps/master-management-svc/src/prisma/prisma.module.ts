import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { PRISMA_ADAPTER } from "@app/shared/prisma/prisma.token";

@Global()
@Module({
  providers: [
    PrismaService,
    {
      provide: PRISMA_ADAPTER,
      useExisting: PrismaService, 
    },

    RepositoryService,
  ],
  exports: [RepositoryService, PrismaService, PRISMA_ADAPTER],
})
export class PrismaModule {}
