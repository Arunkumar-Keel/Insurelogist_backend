import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateSchemaDto } from './dto/schema.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class SchemaService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,

  ) {
    this.repo = new RepositoryService(prisma);
  }
  async createSchema(dto: CreateSchemaDto): Promise<any> {
    const existing = await this.repo.findFirst('schema', {
      name: dto.name,
      version: dto.version,
      lobId: dto.lobId,
      apiCategoryId: dto.apiCategoryId ?? null,
      schemaType: dto.schemaType,
      isDeleted: false,
    });

    if (existing) {
      return ResponseFactory.conflict(ResponseMessages.SCHEMA.ALREADY_EXISTS);
    }
    let parsedjsonSchema = {};
    parsedjsonSchema =
      typeof dto.jsonSchema === 'string'
        ? JSON.parse(dto.jsonSchema)
        : dto.jsonSchema ?? {};
    const newSchema = await this.repo.create('schema', {
      name: dto.name,
      lobId: dto.lobId,
      apiCategoryId: dto.apiCategoryId ?? null,
      schemaType: dto.schemaType,
      version: dto.version,
      jsonSchema: parsedjsonSchema,
      compatibilityMode: dto.compatibilityMode ?? 'backward',
      effectiveFrom: new Date(dto.effectiveFrom),
      effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
      isActive: dto.isActive ?? true,

    });

    return newSchema;
  }
}


