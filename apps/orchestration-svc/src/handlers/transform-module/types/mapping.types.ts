export interface FieldMapping {
  fieldId?: string;
  name?: string;
  externalFieldPath?: string;
  isArrayMapping?: boolean;      // NEW: detect array mappings
  arrayDepth?: number;           // NEW: nesting level
  arrayMetadata?: any;     
  [key: string]: any;
}

export interface FieldDictionary {
  id: string;
  name: string;
  dataTypeId?: string;
  [key: string]: any;
}

