import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateSchemaBindingDto } from './dto/schema-binding.dto';

@Injectable()
export class SchemaBindingService {
    private readonly repo: RepositoryService;
    constructor(private readonly prisma: PrismaService,
      
    ) {
      this.repo = new RepositoryService(prisma);
    }

    async createSchemaBinding(dto: CreateSchemaBindingDto): Promise<any> {
       
        const newSchemaBinding = await this.repo.create('schemaBinding', {
          schemaId: dto.schemaId,
          bindingContext: dto.bindingContext,
          bindingTargetId:dto.bindingTargetId,
          bindingTargetType: dto.bindingTargetType,
          environment: dto.environment,
          versionPinned: dto.versionPinned,
          apiEngineKeyValueStoreId:dto.apiEngineKeyValueStoreId,
          isActive: dto.isActive ?? true,
    
        });
    
        return newSchemaBinding;
      }
}
