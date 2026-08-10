import { Injectable, OnModuleInit, Inject, Logger } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { RpcException } from '@nestjs/microservices';
import { CreateGeneralDocumentGatewayDto, UpdateGeneralDocumentGatewayDto, ListGeneralDocumentsGatewayDto } from '../dtos/general-document.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';

interface generalDocumentServiceGrpc {
  CreateGeneralDocument(data: any): Observable<any>;
  GetGeneralDocument(data: { id: string; meta?: Record<string, any> }): Observable<any>;
  ListGeneralDocuments(data: any): Observable<any>;
  UpdateGeneralDocument(data: any): Observable<any>;
  DeleteGeneralDocument(data: { ids: string[]; meta?: Record<string, any> }): Observable<any>;
}

@Injectable()
export class GeneralDocumentGatewayService implements OnModuleInit {
  private readonly logger = new Logger(GeneralDocumentGatewayService.name);
  private grpcService: generalDocumentServiceGrpc;

  constructor(
    @Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc,
    private readonly fileUploadService: FileUploadService,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<generalDocumentServiceGrpc>('MasterManagementService');
  }

  async createDocument(
    dto: CreateGeneralDocumentGatewayDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>,
  ) {
    let uploadedFileUrl = dto.fileUrl || '';

    if (file) {
      this.logger.log(`Uploading document file: ${file.originalname}`);
      const uploadResult = await this.fileUploadService.uploadFile(
        file,
        'UPLOAD_PATH_GENERAL_DOCUMENT',
        true,
      );
      uploadedFileUrl = uploadResult.filename;
    }

    const payload: any = {
      entityTypeId: dto.entityTypeId,
      entityId: dto.entityId,
      documentType: dto.documentType,
      title: dto.title,
      uin: dto.uin,
      version: dto.version,
      language: dto.language,
      fileUrl: uploadedFileUrl,
      effectiveFrom: dto.effectiveFrom,
      effectiveTo: dto.effectiveTo,
      sortOrder: dto.sortOrder,
      isActive: dto.isActive,
      meta,
    };

    const doc = await firstValueFrom(this.grpcService.CreateGeneralDocument(payload));
    if (!doc) {
      throw new RpcException('GRPC service returned undefined');
    }

    return this.formatResponse(doc);
  }

  async getDocument(id: string, meta?: Record<string, any>) {
    const doc = await firstValueFrom(this.grpcService.GetGeneralDocument({ id, meta }));
    if (!doc) {
      throw new RpcException('General Document not found');
    }
    return this.formatResponse(doc);
  }

  async updateDocument(
    id: string,
    dto: UpdateGeneralDocumentGatewayDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>,
  ) {
    let uploadedFileUrl = dto.fileUrl;

    if (file) {
      this.logger.log(`Uploading updated document file: ${file.originalname}`);
      const uploadResult = await this.fileUploadService.uploadFile(
        file,
        'UPLOAD_PATH_GENERAL_DOCUMENT',
        true,
      );
      uploadedFileUrl = uploadResult.filename;
    }

    const payload: any = {
      id,
      ...dto,
      fileUrl: uploadedFileUrl,
      meta,
    };

    const doc = await firstValueFrom(this.grpcService.UpdateGeneralDocument(payload));
    if (!doc) {
      throw new RpcException('GRPC service returned undefined');
    }

    return this.formatResponse(doc);
  }

  async listDocuments(query: ListGeneralDocumentsGatewayDto) {
    const res = await firstValueFrom(this.grpcService.ListGeneralDocuments(query));
    return {
      items: (res?.items || []).map((doc: any) => this.formatResponse(doc)),
      total: res?.totalItems ?? 0,
      currentPage: res?.currentPage ?? 1,
      totalPages: res?.totalPages ?? 1,
    };
  }

  async deleteDocuments(dto: DeleteDto, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.DeleteGeneralDocument({ ids: dto.ids, meta }));
  }

  private formatResponse(doc: any) {
    return {
      ...doc,
      fileUrl: doc.fileUrl
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_DOCUMENT', doc.fileUrl) ?? doc.fileUrl
        : doc.fileUrl,
    };
  }
}
