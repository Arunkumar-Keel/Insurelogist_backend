export class SchemaOverlay {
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
