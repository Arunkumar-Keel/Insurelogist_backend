import { Controller } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { GrpcMethod } from '@nestjs/microservices';
import { UpdateSchemaOverlayDto, ListSchemaoverlay } from './dto/schema-overlay.dto';
@Controller('schema-overlay')
export class SchemaOverlayController {
  constructor(private readonly schemaOverlayService: SchemaOverlayService) { }

  @GrpcMethod('ApiEngineService', 'CreateSchemaOverlay')
  async createSchemaOverlay(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      overlaySchema: data.overlaySchema ? JSON.parse(data.overlaySchema) : {},


    };
    const overlay = await this.schemaOverlayService.createSchemaOverlay(parsedData);
    const response = {
      ...overlay,
      overlaySchema: JSON.stringify(overlay.overlaySchema ?? {}),

    };

    return response;
  }

  @GrpcMethod('ApiEngineService', 'GetSchemaOverlay')
  async getschemaOverlay(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const schema = await this.schemaOverlayService.getSchemaOverlay(id,meta);
    return {
      ...schema,
      overlaySchema: JSON.stringify(schema.overlaySchema),

    };
  }

   @GrpcMethod('ApiEngineService', 'GetSchemaOverlayTransform')
  async getschemaOverlaytransform(payload: { baseSchemaId: string;iRegistryId:string; meta?: any }) {
    const { baseSchemaId,iRegistryId, meta } = payload;
    const schema = await this.schemaOverlayService.getschemaOverlaytransform(baseSchemaId,iRegistryId,meta);
    return {
      ...schema,
      overlaySchema: JSON.stringify(schema.overlaySchema),

    };
  }

  @GrpcMethod('ApiEngineService', 'UpdateSchemaOverlay')
  async updateSchema(data: { id: string } & UpdateSchemaOverlayDto,meta?:any) {
    const { id, ...dto } = data;
    const parsedDto = {
      ...dto,
      overlaySchema: typeof dto.overlaySchema === 'string' ? JSON.parse(dto.overlaySchema) : dto.overlaySchema,
    };
    const schema = await this.schemaOverlayService.updateSchemaOverlay(id, parsedDto,meta);
    return {
      ...schema,
      overlaySchema: dto.overlaySchema ? JSON.stringify(dto.overlaySchema) : null,
    };
  }
  @GrpcMethod('ApiEngineService', 'DeleteSchemaOverlay')
  async deleteSchema(data: { ids: string[],meta?:any  }) {
    await this.schemaOverlayService.deleteSchema(data.ids,data.meta); return {};
  }
  @GrpcMethod('ApiEngineService', 'ListSchemaOverlay')
  async listSchema(payload: ListSchemaoverlay): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page,
      limit,
      isActive,
      apiCategoryId,
      overlayTypeId,
      deleted,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,

    } = payload;

    const filters = { isActive, deleted, createdBy, updatedBy, apiCategoryId,overlayTypeId };

    const result = await this.schemaOverlayService.listSchema({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });

    const items = result.items.map((overlay) => ({
      ...overlay,
      overlaySchema: JSON.stringify(overlay.overlaySchema),

    }));
    return {
      items: items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }
}
