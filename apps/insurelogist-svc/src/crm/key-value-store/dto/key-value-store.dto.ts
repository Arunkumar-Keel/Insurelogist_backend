import { PartialType } from "@nestjs/mapped-types";

export class CreateKeyValueStoreDto {
    categoryId: string;
    keyName: string;
    code?:string;
    parentKeyId?: string | null;
    sortOrder?: number;
    isActive?: boolean;
}


export class UpdateKeyValueStoreDto extends PartialType(CreateKeyValueStoreDto) { }
export class ListKeyValueStore {
    page?: number;
    limit?: number;
    categoryId?: string;
    code?: string;
    parentKeyId?: string;
    keyName?: string;
    createdBy?: string;
    updatedBy?: string;
    isActive?: boolean;
    deleted?: boolean;
    dropdown?: boolean;
    parent?: boolean;
    sortBy?: string = 'createdAt';
    sortOrder?: 'asc' | 'desc' = 'desc';
    searchTerm?: string;
}