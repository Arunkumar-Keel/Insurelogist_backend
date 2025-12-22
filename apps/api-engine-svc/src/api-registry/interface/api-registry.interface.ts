
export class ApiRegistry{
    id:string;
    iRegistryId:string;
    name:string;
    code:string;
    gProductId:string;
    gSubProductId?:string;
    description?:string;
    apiStatusId:string;
    isActive:boolean;
    createdBy?:string;
    updatedBy?:string;
    isDeleted:boolean;
}


export class InsurerRegistry{
  id:string;
  gInsurerId: string;
  
  isDeleted?:boolean
}