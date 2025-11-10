import { Controller } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateSchemaOverlayDto, UpdateSchemaOverlayDto, ListSchemaoverlay } from './dto/schema-overlay.dto';
@Controller('schema-overlay')
export class SchemaOverlayController {
  constructor(private readonly schemaOverlayService: SchemaOverlayService) { }

  @GrpcMethod('ApiEngineService', 'CreateSchemaOverlay')
  async createSchemaOverlay(data: CreateSchemaOverlayDto) {
    return this.schemaOverlayService.createSchemaOverlay(data);
  }

  @GrpcMethod('ApiEngineService', 'GetSchemaOverlay')
  async getschemaOverlay({ id }: { id: string }) {
    const schema = await this.schemaOverlayService.getSchemaOverlay(id);
    return schema;
  }

  @GrpcMethod('ApiEngineService', 'UpdateSchemaOverlay')
  async updateSchema(data: { id: string } & UpdateSchemaOverlayDto) {
    const { id, ...dto } = data;
    const schema = await this.schemaOverlayService.updateSchemaOverlay(id, dto);
    return schema
  }
  @GrpcMethod('ApiEngineService', 'DeleteSchemaOverlay')
  async deleteSchema(data: { ids: string[] }) {
    await this.schemaOverlayService.deleteSchema(data.ids); return {};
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
      deleted,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,

    } = payload;

    const filters = { isActive, deleted, createdBy, updatedBy, apiCategoryId };

    const result = await this.schemaOverlayService.listSchema({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });

    const parsedItems = result.items

    return {
      items: parsedItems,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }
}
