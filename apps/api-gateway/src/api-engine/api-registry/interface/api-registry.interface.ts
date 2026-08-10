import { ApiStatus } from "@app/shared/enums/api-engine-svc.enums";

export class ApiRegistry{
    id:string;
    iRegistryId:string;
    name:string;
    code:string;
    gProductId:string;
    gSubProductId?:string;
    variantId?:string;
    description?:string;
    apiStatusId:string;
    isActive:boolean
}