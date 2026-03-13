import { Controller} from '@nestjs/common';
import { PageService } from './page.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreatePageDto, ListPageFilterDto, UpdatePageDto } from './dto/page.dto';

@Controller('page')
export class PageController {
  constructor(private readonly pageService: PageService) {}

  @GrpcMethod('InsurelogistService', 'CreatePage')
    async createPage(data: CreatePageDto & { meta?: any }) {
      return this.pageService.createPage(data);
    }
  
    @GrpcMethod('InsurelogistService', 'GetPage')
    async getPage(payload: { id: string; meta?: any }) {
      const { id, meta } = payload;
      const category = await this.pageService.getpage(id, meta);
      return category;
    }
  @GrpcMethod('InsurelogistService', 'ListPage')
async listPage(payload: ListPageFilterDto): Promise<{
  items: any[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}> {

  const {
    page,
    limit,
    isActive,
    pageCode,
    createdBy,
    updatedBy,
    pageName,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false
  } = payload;

  // Normalize pagination (IMPORTANT FIX)
  const pageNumber = page && page > 0 ? page : 1;
  const limitNumber = limit && limit > 0 ? limit : 10;

  const filters: Record<string, any> = {};

  if (isActive !== undefined) filters.isActive = isActive;
  if (pageCode) filters.pageCode = pageCode;
  if (createdBy) filters.createdBy = createdBy;
  if (updatedBy) filters.updatedBy = updatedBy;
  if (pageName) filters.pageName = pageName;

  const result = await this.pageService.listPage({
    page: pageNumber,
    limit: limitNumber,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });

  return {
    items: result.items,
    total: result.total,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
  };
}
  
    @GrpcMethod('InsurelogistService', 'UpdatePage')
    async updatePage(data: { id: string, meta?: any } & UpdatePageDto) {
      const { id, meta, ...dto } = data;
      return this.pageService.updatePage(id, dto, meta);
    }
    @GrpcMethod('InsurelogistService', 'DeletePage')
    async deletePage(data: { ids: string[], meta?: any }) {
      await this.pageService.deletePage(data.ids, data.meta); return {};
    }
}
