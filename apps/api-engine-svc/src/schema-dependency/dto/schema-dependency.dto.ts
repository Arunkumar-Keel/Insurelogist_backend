import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { PartialType } from '@nestjs/mapped-types';

export class CreateSchemaDependencyDto {
  schemaId: string;
  dependsOnSchemaId: string;
  dependencyTypeId: string;
  versionConstraint?: string;
  isRequired?: boolean;
  isActive?: boolean;
  updatedAt:Date;
  updatedBy:string;
  createdBy:string;
  deletedAt:string;
}

export class UpdateSchemaDependencyDto extends PartialType(CreateSchemaDependencyDto) {}


export class ListSchemaDependencyDto extends PaginationDto {
  schemaId?: string;
  dependsOnSchemaId?: string;
  dependencyTypeId?:string;
}