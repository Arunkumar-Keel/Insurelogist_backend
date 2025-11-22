export class SchemaOverlay {
    baseSchemaId:string;
    iRegistryId:string;
    overlayName:string;
    overlaySchema:Record<string, any>;
    overlayType:string;
    apiVersion:string;
    priority:string;
    effectiveFrom:string;
    effectiveTo:string;
    isActive:boolean;
    isDeleted:boolean;
}
