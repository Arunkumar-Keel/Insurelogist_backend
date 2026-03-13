import { PaginationDto } from "@app/shared/dtos/pagination.dto";


export class CreatePageDto {
    pageName: string;
    pageCode: string;
    description?: string;
    isActive?: boolean;
    createdBy:string;
    isDeleted?:boolean;
}

export class UpdatePageDto {
    pageName?: string;
    pageCode?: string;
    description?: string;
    isActive?: boolean;
    updatedBy:string;

}

export class ListPageFilterDto extends PaginationDto {
  pageName?: string;
  pageCode?: string;
}
