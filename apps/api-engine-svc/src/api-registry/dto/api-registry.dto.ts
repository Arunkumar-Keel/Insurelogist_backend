import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";

export class CreateApiRegistryDto {
        iRegistryId:string;
        name:string;
        code:string;
        gProductId:string;
        gSubProductId?:string;
        variantId?:string;
        description?:string;
        apiStatusId:string;
        isActive:boolean;
        createdAt:Date;
        updatedAt:Date;
        createdBy:string;
        updatedBy:string;
        deletedBy:string;

}

export class UpdateApiRegistryDto extends PartialType(CreateApiRegistryDto) {}
export class ListApiRegistryDto  extends PaginationDto{
        iRegistryId:string;
        gProductId:string;
        apiStatusId:string;
        gSubProductId:string;
        variantId?:string;

}