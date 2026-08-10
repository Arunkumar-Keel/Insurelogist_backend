import { PartialType } from '@nestjs/mapped-types';

export class CreateGeneralDocumentDto {
  entityTypeId: string;
  entityId: string;
  documentType: any;
  title: string;
  uin?: string;
  version?: string;
  language?: string;
  fileUrl: string;
  fileSizeBytes?: number;
  effectiveFrom?: string;
  effectiveTo?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export class UpdateGeneralDocumentDto extends PartialType(CreateGeneralDocumentDto) {}

export class SearchGeneralDocumentDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}

export class ListGeneralDocumentMasterDto {
  page?: number;
  limit?: number;
  entityTypeId?: string;
  entityId?: string;
  documentType?: DocumentType;
  title?: string;
  uin?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}