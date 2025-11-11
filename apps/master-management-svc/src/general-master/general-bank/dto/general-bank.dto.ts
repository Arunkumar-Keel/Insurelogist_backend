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
