import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { GeneralDocumentService } from './general-document.service';
import { CreateGeneralDocumentDto, UpdateGeneralDocumentDto } from './dto/general-document.dto';

@Controller()
export class GeneralDocumentController {
  constructor(private readonly generalDocumentService: GeneralDocumentService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralDocument')
  async createDocument(data: CreateGeneralDocumentDto & { meta?: any }) {
    const { meta, ...dto } = data;
    return this.generalDocumentService.createDocument(dto as any, meta);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralDocument')
  async getDocument(data: { id: string; meta?: any }) {
    return this.generalDocumentService.getDocument(data.id, data.meta);
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralDocument')
  async updateDocument(data: { id: string; meta?: any } & UpdateGeneralDocumentDto) {
    const { id, meta, ...dto } = data;
    return this.generalDocumentService.updateDocument(id, dto as any, meta);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralDocuments')
  async listDocuments(data: any) {
    return this.generalDocumentService.listDocuments({
      page: data.page,
      limit: data.limit,
      entityTypeId: data.entityTypeId,
      entityId: data.entityId,
      documentType: data.documentType,
      title: data.title,
      uin: data.uin,
      isActive: data.isActive,
      isDeleted: data.isDeleted,
      sortBy: data.sortBy,
      sortOrder: data.sortOrder,
      searchTerm: data.searchTerm,
    });
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralDocument')
  async deleteDocument(data: { ids: string[]; meta?: any }) {
    await this.generalDocumentService.deleteDocument(data.ids, data.meta);
    return {};
  }
}
