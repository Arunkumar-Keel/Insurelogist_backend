import { Injectable } from '@nestjs/common';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { DataTransformerService } from '../../../../libs/shared/src/data-transformers/data-tranformer.service';
import { ResponseFactory } from '@app/shared';
import { XMLParser } from 'fast-xml-parser';

@Injectable()
export class TransformService {
  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService
  ) { }

  /* ======================================================
        FETCH METADATA
  ======================================================= */

  async getFieldDictionary(id: string) {
    return this.grpc.verify(
      'api_engine',
      'getFieldDictionary',
      { id },
      'FieldDictionary',
      { returnData: true }
    );
  }

  async getTransformFn(id: string) {
    return this.grpc.verify(
      'api_engine',
      'getTransformFnDictionary',
      { id },
      'TransformFnDictionary',
      { returnData: true }
    );
  }

  async getFieldMapping(iRegistryId: string, apiCategoryId: string, dataDirectionId: string) {
    return this.grpc.verify(
      'api_engine',
      'getFieldMap',
      { iRegistryId, apiCategoryId, dataDirectionId },
      'getFieldMapping',
      { returnData: true }
    );
  }

  async getApiEngineKeyValueStore(id: string) {
    return this.grpc.verify(
      'api_engine',
      'getApiEngineKeyValueStore',
      { id },
      'getApiEngineKeyValueStore',
      { returnData: true }
    );
  }

  async getApiEngineKeyValueStoreKeyName(keyName: string) {
    return this.grpc.verify(
      'api_engine',
      'getApiEngineKeyValueStoreKeyName',
      { keyName },
      'getApiEngineKeyValueStoreKeyName',
      { returnData: true }
    );
  }

  async getApiEngineKeyValueCategory(id: string) {
    return this.grpc.verify(
      'api_engine',
      'getApiEngineKeyValueCategory',
      { id },
      'getApiEngineKeyValueCategory',
      { returnData: true }
    );
  }

  /* ======================================================
        SCHEMA FETCH (dynamic)
  ======================================================= */

  async getSchemaForDirection(apiCategoryId: string, schemaTypeId: string) {
    const schema = await this.grpc.verify(
      'api_engine',
      'getSchemaResponse',
      {
        apiCategoryId,
        schemaTypeId
      },
      'Schema',
      { returnData: true }
    );

    if (schema?.jsonSchema && typeof schema.jsonSchema === 'string') {
      schema.jsonSchema = JSON.parse(schema.jsonSchema);
    }

    return schema;
  }

  async getApiSchemaRequest(requestSchemaId: string, apiCategoryId: string) {
    const schema = await this.grpc.verify(
      'api_engine',
      'getApiSchema',
      {
        requestSchemaId,
        apiCategoryId,
      },
      'apiOperation',
      { returnData: true }
    );

    return schema;
  }

  async getApiSchemaResponse(responseSchemaId: string, apiCategoryId: string) {
    const schema = await this.grpc.verify(
      'api_engine',
      'getApiSchemaResponse',
      {
        responseSchemaId,
        apiCategoryId,
      },
      'apiOperation',
      { returnData: true }
    );

    return schema;
  }

  async getSchema(id: string) {
    const schema = await this.grpc.verify(
      'api_engine',
      'getSchema',
      {
        id,
      },
      'schema',
      { returnData: true }
    );
    if (schema?.jsonSchema && typeof schema.jsonSchema === 'string') {
      schema.jsonSchema = JSON.parse(schema.jsonSchema);
    }

    return schema;
  }

  /* ======================================================
        HELPERS: emptiness check + flatten
  ======================================================= */

  private isEmptyValue(v: any): boolean {
    if (v === undefined || v === null) return true;
    if (typeof v === 'string') return v.trim() === '';
    if (Array.isArray(v)) return v.length === 0;
    return false;
  }

  private flattenObjectPaths(obj: any, prefix = ''): string[] {
    const paths: string[] = [];

    if (obj === null || obj === undefined) return paths;

    if (typeof obj !== 'object' || Array.isArray(obj)) {
      if (prefix) paths.push(prefix);
      return paths;
    }

    for (const key of Object.keys(obj)) {
      const newPrefix = prefix ? `${prefix}.${key}` : key;
      paths.push(newPrefix);
      const child = obj[key];
      if (child && typeof child === 'object' && !Array.isArray(child)) {
        paths.push(...this.flattenObjectPaths(child, newPrefix));
      }
    }

    return paths;
  }

  
      // PATH ACCESS: getInternalValue (supports arrays & brackets)

private getInternalValue(data: any, fieldPath: string): any {
  if (!data || !fieldPath) return undefined;

  // Normalize: convert brackets to dot notation (customer[0].req_id → customer.0.req_id)
  fieldPath = fieldPath.replace(/\[(\d+)\]/g, '.$1');

  const parts = fieldPath.split('.');

  function recursiveLookup(obj: any, index: number): any {
    if (obj === undefined || obj === null) return undefined;

    const key = parts[index];

    if (Array.isArray(obj)) {
      if (!isNaN(Number(key))) {
        return recursiveLookup(obj[Number(key)], index + 1);
      } else {
        for (const item of obj) {
          const result = recursiveLookup(item, index);
          if (result !== undefined) return result;
        }
        return undefined;
      }
    }

    const value = obj[key];

    if (index === parts.length - 1) return value;

    return recursiveLookup(value, index + 1);
  }

  let val = recursiveLookup(data, 0);

  if (val === undefined) {
    const fallbackPath = fieldPath.replace(/\.0/g, ''); 
    if (fallbackPath !== fieldPath) {
      const fallbackParts = fallbackPath.split('.');
      val = recursiveLookup(data, 0);
    }
  }

  return val;
}

/* ======================================================
      REQUIRED-FIELD VALIDATION — strict (throws on missing/empty)
======================================================= */
private validateRequiredFields(schema: any, input: any) {
  const required = schema?.jsonSchema?.required || [];
  const missing: string[] = [];

  for (const field of required) {
    const value = this.getInternalValue(input, field);

    if (this.isEmptyValue(value)) {
      missing.push(field);
      continue;
    }
  }

  if (missing.length > 0) {
    throw ResponseFactory.badRequest(`Missing required fields: ${missing.join(', ')}`);
  }

  return true;
}


  

  /* ======================================================
        singleRecordValidator (loads schema and validates)
  ======================================================= */

  private async getSchemaIdForMappings(dataDirection: string, requestSchemaId: string, responseSchemaId: string, apiCategoryId: string) {
    if (dataDirection === 'request') {
      const apiSchema = await this.getApiSchemaRequest(requestSchemaId, apiCategoryId);
      return apiSchema?.requestSchemaId || requestSchemaId;
    } else {
      const apiSchema = await this.getApiSchemaResponse(responseSchemaId, apiCategoryId);
      return apiSchema?.responseSchemaId || responseSchemaId;
    }
  }

  private async singleRecordValidator(internalData: any, mappings: any) {
    {
  internalData= {
    "id_type": "kmm",
    "id_num": "123",
    "dob": "1997/08/09",
    "full_name": "kk",
    "gender": "FEMALE",
    "url_type": "kk",
    "system_name": "kk",
    "user_id": "ll",
    "customer":{
    "req_id": "hhhhv"
    },
    "customer_type": "arul"
   
   
    
  }
}
    const {
      dataDirection,
      requestSchemaId,
      responseSchemaId,
      apiCategoryId
    } = mappings;

    //  determine schemaId
    const schemaId = await this.getSchemaIdForMappings(dataDirection, requestSchemaId, responseSchemaId, apiCategoryId);

    if (!schemaId) {
      throw new Error(`No schemaId found for dataDirection = ${dataDirection}`);
    }


    //  load schema
    const Schema = await this.getSchema(schemaId);

    if (!Schema) {
      throw new Error(`Schema not found for schemaId: ${schemaId}`);
    }


    //  validate required fields (only for request direction)
    if (dataDirection === 'request') {
      if (Schema?.jsonSchema?.required) {
        this.validateRequiredFields(Schema, internalData);
      }
    }

    return true;
  }

  /* ======================================================
        SOAP parsing helper
  ======================================================= */

  private parseSoapData(input: any): any {
    if (typeof input !== 'string') return input;

    // Detect if XML
    if (!input.trim().startsWith('<')) return input;

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      allowBooleanAttributes: true,
      parseAttributeValue: true,
      parseTagValue: true,
    });

    let parsed;
    try {
      parsed = parser.parse(input);
    } catch (err) {
      return input;
    }

    // Extract SOAP Body if exists
    const body =
      parsed['soap:Envelope']?.['soap:Body'] ||
      parsed['Envelope']?.['Body'] ||
      parsed['SOAP-ENV:Envelope']?.['SOAP-ENV:Body'];

    if (!body) return parsed;

    const firstBodyElement = Object.values(body)[0] as { internalData?: any };

    if (firstBodyElement?.internalData) {
      return firstBodyElement.internalData;
    }

    return firstBodyElement;
  }

  /* ======================================================
        datatype validation & setNestedValue
  ======================================================= */

  private validateDataType(value: any, typeName: string): boolean {
    if (value === null || value === undefined) return false;

    switch (typeName.toLowerCase()) {
      case 'string':
        return typeof value === 'string';

      case 'number':
      case 'integer':
        return !isNaN(Number(value));

      case 'boolean':
        return value === true || value === false;

      case 'date':
        return !isNaN(Date.parse(value));

      case 'array':
        return Array.isArray(value);

      case 'object':
        return typeof value === 'object' && !Array.isArray(value);

      default:
        return true; // unknown datatype → assume valid
    }
  }

  private setNestedValue(obj: any, path: string, value: any) {
    path = path.replace(/\[(\d+)\]/g, '.$1');
    const parts = path.split('.');

    let current = obj;

    for (let i = 0; i < parts.length; i++) {
      const key = parts[i];

      // Final segment
      if (i === parts.length - 1) {
        current[key] = value;
        return;
      }

      // Create next level object if not exists
      if (!current[key]) {
        // array index
        if (!isNaN(Number(parts[i + 1]))) {
          current[key] = [];
        } else {
          current[key] = {};
        }
      }

      current = current[key];
    }
  }

  /* ======================================================
       MAIN TRANSFORM LOGIC
  ======================================================= */

  async schemaValidator(internalData: any, mappings: any) {
//     internalData=`<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
//   <soap:Body>
//     <ns2:CustomerResponse xmlns:ns2="http://example.com">
//       <internalData>
//         <id_type>kmm</id_type>
//         <id_num>123</id_num>
//         <dob>30-08-1997</dob>
//         <full_name>kk</full_name>
//         <gender>FEMALE</gender>
//         <url_type>kk</url_type>
//         <system_name>kk</system_name>
//         <user_id>ll</user_id>
//         <customer>
//           <req_id>hhhhv</req_id>
//         </customer>
//         <customer_type>arul</customer_type>
//       </internalData>
//     </ns2:CustomerResponse>
//   </soap:Body>
// </soap:Envelope>
// `
    // Parse SOAP if needed
    internalData = this.parseSoapData(internalData);

    

    if (!internalData) {
      throw ResponseFactory.badRequest('Invalid SOAP response: missing internalData');
    }

   

    if (Array.isArray(internalData)) {
      for (let i = 0; i < internalData.length; i++) {
        try {
          await this.singleRecordValidator(internalData[i], mappings);
        } catch (err: any) {
          throw ResponseFactory.badRequest(`Error in record #${i + 1}: ${err?.message || err}`);
        }
      }
      return true;
    }

    // Single object case
    await this.singleRecordValidator(internalData, mappings);
    return true;
  }

  private normalizeFieldPath(fieldPath: string, internalData: any): string {
    if (!fieldPath) return fieldPath;

    // Convert customer[0].name → customer.0.name
    fieldPath = fieldPath.replace(/\[(\d+)\]/g, '.$1');

    const parts = fieldPath.split('.');
    //  Try suffix slices ("kyc.customer.id" → "customer.id", "id")
    for (let start = 0; start < parts.length; start++) {
      const subPath = parts.slice(start).join('.');
      const val = this.getInternalValue(internalData, subPath);
      if (val !== undefined) return subPath;
    }

    // Try searching the entire object for a matching leaf key
    const leaf = parts[parts.length - 1];

    const allPaths = this.flattenObjectPaths(internalData);

    const match = allPaths.find(p => p.endsWith('.' + leaf) || p === leaf);
    if (match) return match;

    //  Fallback: original
    return fieldPath;
  }
private detectAndParseInput(input: any): any {
  // Case 1: Already JSON object
  if (typeof input === 'object') {
    return input;
  }

  // Case 2: Not a string → return as-is
  if (typeof input !== 'string') {
    return input;
  }

  const trimmed = input.trim();

  // Case 3: It's JSON string
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return input; // invalid JSON, return raw
    }
  }

  // Case 4: It's XML → treat as SOAP
  if (trimmed.startsWith('<')) {
    return this.parseSoapData(trimmed);
  }

  // Default: return as-is
  return input;
}


  async validateTransformedData(output: any, fieldDicts: any[]) {
    const errors: string[] = [];

    for (const fd of fieldDicts) {
      if (!fd.dataTypeId) continue;

      const value = this.getInternalValue(output, fd.name);
      const kv = await this.getApiEngineKeyValueStore(fd.dataTypeId);
      const typeName = kv?.keyName;

      if (typeName && !this.validateDataType(value, typeName)) {
        errors.push(`${fd.name} expected type ${typeName}, got value: ${value}`);
      }
    }

    if (errors.length > 0) {
      throw ResponseFactory.badRequest(`Data type validation errors: ${errors.join('; ')}`);
    }

    return true;
  }

  private getEnumForField(schema: any, fieldPath: string): any[] | undefined {
    if (!schema?.jsonSchema?.properties) return undefined;

    const parts = fieldPath.split('.');
    let prop = schema.jsonSchema.properties;

    for (let i = 0; i < parts.length; i++) {
      const key = parts[i];
      if (!prop) return undefined;

      if (prop[key]) {
        if (i === parts.length - 1) return prop[key].enum; // found enum
        else prop = prop[key].properties;
      } else return undefined;
    }

    return undefined;
  }

  async transformData(internalData: any, mappings: any) {
  //    internalData= {
  //   "id_type": "kmm",
  //   "id_num": "123",
  //   "dob": "1997/08/09",
  //   "full_name": "kk",
  //   "gender": "FEMALE",
  //   "url_type": "kk",
  //   "system_name": "kk",
  //   "user_id": "ll",
  //   "customer":{
  //   "req_id": "hhhhv"
  //   },
  //   "customer_type": "arul"
   
   
    
  // }

//     internalData=`<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
//   <soap:Body>
//     <ns2:CustomerResponse xmlns:ns2="http://example.com">
//       <internalData>
//         <id_type>kmm</id_type>
//         <id_num>123</id_num>
//         <dob>30-08-1997</dob>
//         <full_name>kk</full_name>
//         <gender>FEMALE</gender>
//         <url_type>kk</url_type>
//         <system_name>kk</system_name>
//         <user_id>ll</user_id>
//         <customer>
//           <req_id>hhhhv</req_id>
//         </customer>
//         <customer_type>arul</customer_type>
//       </internalData>
//     </ns2:CustomerResponse>
//   </soap:Body>
// </soap:Envelope>
// `
    // Use real incoming internalData in prod; here we assume it's passed in
    // Parse SOAP if required and validate required fields

      internalData = this.detectAndParseInput(internalData);
    await this.schemaValidator(internalData, mappings);

    const { iRegistryId, apiCategoryId, dataDirection } = mappings;
    const keyName = await this.getApiEngineKeyValueStoreKeyName(dataDirection);

    const categoryIds = keyName.items.map(i => i.categoryId);
    const categories = await Promise.all(
      categoryIds.map(id => this.getApiEngineKeyValueCategory(id))
    );

    const dataDirectionCategory = categories.find(
      c => c.categoryName === 'DataDirection'
    );

    const dataDirectionItem = keyName.items.find(
      item => item.categoryId === dataDirectionCategory.id
    );

    const dataDirectionId = dataDirectionItem?.id;

    // Get actual mappings
    const mappingRes = await this.getFieldMapping(
      iRegistryId,
      apiCategoryId,
      dataDirectionId
    );

    // Get field dictionary entries
    const fieldDicts = await Promise.all(
      mappingRes.items.map(i => this.getFieldDictionary(i.fieldId))
    );

    const output: any = {};

    for (const mappingRecord of mappingRes.items) {
      const { fieldId, transformFnId } = mappingRecord;
      const fd = fieldDicts.find(f => f.id === fieldId);
      if (!fd) continue;

      const original = fd.name; // e.g., "kyc.customer.req_id"
      const normalized = this.normalizeFieldPath(original, internalData);
      let value = this.getInternalValue(internalData, normalized);
      let transformedValue = value;

      if (transformFnId) {
        try {
          const meta = await this.getTransformFn(transformFnId);
          transformedValue = await this.dataTransformer.transform(
            value,
            meta.code,
            meta.configSchema
          );
        } catch (err) {
          // swallow transform errors or log if needed
        }
      }

      // Validate datatype
      if (fd.dataTypeId) {
        const kv = await this.getApiEngineKeyValueStore(fd.dataTypeId);
        const typeName = kv?.keyName;
        if (typeName && !this.validateDataType(transformedValue, typeName)) {
          transformedValue = null;
        }
      }

      //  BUILD NESTED STRUCTURE BASED ON `fieldDict.name`
      const parts = original.split('.');
      let current = output;

      for (let i = 0; i < parts.length; i++) {
        const key = parts[i];
        if (i === parts.length - 1) {
          current[key] = transformedValue ?? '';
        } else {
          if (!current[key]) current[key] = {};
          current = current[key];
        }
      }
    }

    console.log('FINAL OUTPUT:', output);
    return output;
  }
}
