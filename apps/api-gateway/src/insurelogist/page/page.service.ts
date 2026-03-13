import { CreatePageDto, UpdatePageDto } from './dto/page.dto';
import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListPage, Page } from './interface/page.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface ICrmServiceGrpc {
  createPage(data: CreatePageDto, meta?: Record<string, any>): Observable<Page>;
  getPage(data: { id: string, meta?: Record<string, any> }): Observable<Page>;
  listPage(data: { page: number; limit: number }): Observable<{
    items: Page[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  updatePage(data: { id: string, meta?: Record<string, any> } & UpdatePageDto): Observable<Page>;
  deletePage(data: { ids: string[], meta?: Record<string, any> }): Observable<{}>;

}
@Injectable()
export class PageService {
  private grpcService: ICrmServiceGrpc;

  constructor(@Inject('INSURELOGIST') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<ICrmServiceGrpc>('InsurelogistService');
  }


  async createPage(dto: CreatePageDto, meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.createPage(payload));
  }

  async getPage(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getPage({ id, meta }));
  }

  async listPage(pagination: ListPage) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = pagination;
    const grpcPayload: any = {
      page,
      limit,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
      ...filters,
    };
    const res = await firstValueFrom(
      this.grpcService.listPage(grpcPayload)
    );
    const total = res.total ?? 0;
    return {
      items: res.items || [],
      total: total,
      currentPage: res.currentPage ?? page,
      totalPages: res.page ?? (limit ? Math.ceil(total / limit) : 0),
      limit,
    };
  }

  async updatePage(dto: UpdatePageDto & { id: string }, meta?: any) {
    return await firstValueFrom(this.grpcService.updatePage({ ...dto, meta }));
  }

  async deletePage(dto: DeleteDto, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deletePage({ ids: dto.ids, meta })
    );
  }
}
