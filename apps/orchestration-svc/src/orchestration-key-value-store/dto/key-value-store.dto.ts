import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";
import { Transform } from "class-transformer";
import { IsOptional } from "class-validator";

export class CreateOrchestrationKeyValueStoreDto {
    categoryId: string;
    keyName: string;
    code?:string;
    parentKeyId?: string | null;
    @IsOptional()
    @Transform(({ value }) => {
        if (!value) return {};
        if (typeof value === "string") {
            try {
                return JSON.parse(value);
            } catch {
                return {};
            }
        }
        if (typeof value === "object") {
            return value;
        }
        return {};
    })
    metadata?: Record<string, any>;
    isActive?: boolean;
    createdBy:string;
}

export class UpdateOrchestrationKeyValueStoreDto extends PartialType(CreateOrchestrationKeyValueStoreDto) { }

export class ListOrchestrationKeyValueStoreDto extends PaginationDto {
    categoryId?: string;
    parentKeyId?: string;
    parent?: boolean;
    keyName?: string;
    code?:string;
    storeCode?:string;


}


