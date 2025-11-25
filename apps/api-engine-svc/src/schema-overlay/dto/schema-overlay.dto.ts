import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";

export class CreateSchemaOverlayDto {
    baseSchemaId:string;
    iRegistryId:string;
    overlayName:string;
    overlaySchema:Record<string, any>;
    overlayTypeId:string;
    apiVersion:string;
    priority:string;
    effectiveFrom:string;
    effectiveTo:string;
    isActive:boolean;
    isDeleted:boolean;
}

export class UpdateSchemaOverlayDto extends PartialType(CreateSchemaOverlayDto){}

export class ListSchemaoverlay extends PaginationDto {
    apiCategoryId?: string;
    overlayTypeId?:string;

}