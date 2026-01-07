
export class FieldDictionary {
  name: string;
  label: string;
  dataTypeId?: string;
  constraints?: Record<string, any>;
  widgetTypeId?: string;
  widgetOptions?: Record<string, any>;
  fieldCategoryId?: string;
  isRequired?: boolean;
  gProductId?: string;
  description?: string;
  isActive?: boolean;
  dataSourceType?:string;
  dataSourceConfig?:Record<string, any>;
}
