import { ApiStatus } from "@app/shared/enums/api-engine-svc.enums";
import { InsurerRegistry } from "../../insurer_registry/interface/insurer-registry.interface";

export class ApiRegistry{
    id:string;
    iRegistryId:string;
    name:string;
    code:string;
    gProductId:string;
    description?:string;
    status:ApiStatus;
    isActive:boolean;
    createdBy?:string;
    updatedBy?:string;
    isDeleted:boolean;
    insurerRegistry?: InsurerRegistry | null;
}