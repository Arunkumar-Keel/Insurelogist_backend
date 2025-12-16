import { PaginationDto } from "@app/shared/dtos/pagination.dto";

export class CreateGeneralBankDto {
  name: string;
    logo?: string;  
  isActive?: boolean;
}

export class UpdateGeneralBankDto {
    id?:string;
  name: string;
    logo?: string;  
  isActive?: boolean;
    updatedAt : Date;

}

export class ListGeneralBank extends PaginationDto{
     name: string;
    logo?: string;  

}
