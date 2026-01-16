
export class FieldDictionary {
    id:string;
    name: string;
    label: string;
    dataTypeId?: string;
    constraints?: Record<string, any>;
    widgetTypeId?: string;
    widgetOptions?:Record<string, any>;
    fieldCategoryId?: string;
    isRequired?: boolean;
    gProductId: string;
    gSubProductId?:string;
    description?: string;
    isActive?: boolean;
    isDeleted?:boolean;
    dataSourceType?:string;
    dataSourceConfig?:Record<string, any>;
}
