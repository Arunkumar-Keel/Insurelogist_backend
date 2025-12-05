import { Injectable } from '@nestjs/common';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { DataTransformerService } from '../utils/helper-services/data-tranformer.service';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class TransformService {
  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService
  ) {}

  /* ======================================================
        FETCH METADATA
  ======================================================= */

 async getFieldDictionary(id: string) {
  const result = await this.grpc.verify(
    'api_engine',
    'getFieldDictionary',
    { id },
    'FieldDictionary',
    { returnData: true }

  );
  return result;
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
 async getFieldMapping(iRegistryId: string,apiCategoryId:string) {
    const result = await this.grpc.verify(
      'api_engine',
      'getFieldMap',
      { iRegistryId,apiCategoryId }, 
      'getFieldMapping',
      { returnData: true }
    );
    return result;
}

async getApiEngineKeyValueStore(id: string) {
    const result = await this.grpc.verify(
      'api_engine',
      'getApiEngineKeyValueStore',
      {  id }, 
      'getApiEngineKeyValueStore',
      { returnData: true }
    );
    return result;
}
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

  return schema;
}

 async getSchemaForField(fieldId: string,apiCategoryId:string) {
  const mappingRecord = await this.getFieldMapping(fieldId,apiCategoryId);
  console.log(mappingRecord,"mappingRecord")
  if (!mappingRecord?.dataDirectionId) return null;


}

 private buildNestedObject(fieldPaths: string[]) {
    const root: any = {};

    for (const path of fieldPaths) {
      const parts = path.split('.');
      let curr = root;

      for (let i = 0; i < parts.length; i++) {
        const key = parts[i];

        if (!curr[key]) {
          curr[key] = (i === parts.length - 1) ? null : {};
        }

        curr = curr[key];
      }
    }

    return root;
  }

 private normalizeExternalPath(path: string) {
    if (!path) return null;
    return path.includes('.') ? path.split('.').pop() : path;
  }

  // Check field exists in JSON schema
  private schemaHasField(fieldName: string, schema: any): boolean {
    return schema?.properties?.[fieldName] !== undefined;
  }

  // Check field is required
  private isFieldRequired(fieldName: string, schema: any): boolean {
    if (!schema || !schema.required) return false;
    return schema.required.includes(fieldName);
  }
  /* ======================================================
        MAIN TRANSFORM LOGIC
  ======================================================= */

async transformInternalToExternal(internalData: any, mappings: any[]) {
  const output: any = {};
//  internalData={
//     "req_id": "hhhhv",
//     "customer_type": "arul"

// }
  const foundFields = new Set<string>();

  let parsedSchema: any = null;
  for (const map of mappings) {
    const { iRegistryId,apiCategoryId,dataDirectionId } = map;

 const schemaRes = await this.getSchemaForDirection(apiCategoryId,dataDirectionId);
    const jsonSchema = JSON.parse(schemaRes.jsonSchema);

const mappingRes = await this.getFieldMapping(iRegistryId, apiCategoryId);
if (!mappingRes?.items?.length) continue;
const fieldIds = mappingRes.items.map(item => item.fieldId);
const fieldDictionaryRecords = await Promise.all(
  fieldIds.map(id => this.getFieldDictionary(id))
);
const internalFieldNames = fieldDictionaryRecords.map(fd => fd.name);
console.log(internalFieldNames,"internalFieldName")
 const nestedInternalObj = this.buildNestedObject(internalFieldNames);
      console.log("Nested Internal Object:", nestedInternalObj);

console.log(fieldDictionaryRecords,"fieldDictionaryRecords");

// Find the mapping for the current field
const mappingRecord = mappingRes.items.find(
  (item) => item.iRegistryId === iRegistryId
);

if (!mappingRecord) continue;

for (const mappingRecord of mappingRes.items) {

  const externalPath = mappingRecord.externalFieldPath;
  console.log("externalPath:", externalPath);
  
const normalizedField = this.normalizeExternalPath(externalPath);

if (!normalizedField) {
  console.warn(`Skipping invalid externalPath: ${externalPath}`);
  continue;
}

const exists = this.schemaHasField(normalizedField, jsonSchema);
const required = this.isFieldRequired(normalizedField, jsonSchema);

console.log({
  externalPath,
  normalizedField,
  existsInSchema: exists,
  isRequired: required
});

}

  
  }

}

}
