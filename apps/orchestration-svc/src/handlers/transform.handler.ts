import { Injectable } from '@nestjs/common';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { DataTransformerService } from '../../../../libs/shared/src/data-transformers/data-tranformer.service';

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
    'GetFieldDictionary',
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
 async getFieldMapping(id: string) {
    const result = await this.grpc.verify(
      'api_engine',
      'getFieldMap',
      { fieldId: id }, 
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
    console.log()
    return result;
}


  /* ======================================================
        MAIN TRANSFORM LOGIC
  ======================================================= */

  async transformInternalToExternal(internalData: any, mappings: any[]) {
    const output: any = {};
 internalData = {
  customer: {
    dob: "kjjj",
    last_name:"arul"
  }
};

    for (const map of mappings) {
      const { fieldId, transformFnId } = map;
      // -------------------------
      // 1. Fetch field dictionary
      // -------------------------
      const field = await this.getFieldDictionary(fieldId);
      if (!field) continue;

      const internalKey = field.name;   
      console.log(internalKey,"njnjjnjn")
          // Example: "customerName"
     const mappingRecord = await this.getFieldMapping(fieldId);
     console.log(mappingRecord,"jnjnnjnjnjnjnjnjnjnjn")
    
    const externalKey = mappingRecord.externalFieldPath; // e.g., "req_id"
    console.log(internalKey, externalKey, "keys");
    console.log(internalData,"internal");
       let value = this.getValueFromPath(internalData, internalKey);
    console.log("Internal Value:", value);
              console.log(value,"vsalird")


      // -------------------------
      // 2. Apply transform if exists
      // -------------------------
      if (transformFnId) {
        const fn = await this.getTransformFn(transformFnId);
console.log(fn,"jnjnjnjn")
        const transformCode = fn.code;    // Example: "to_upper"
        const config = fn.config || {};            // Optional config

        value = this.dataTransformer.transform(value, transformCode, config);
      }

      // -------------------------
      // 3. Set into output
      // -------------------------
      output[externalKey] = value;
    }

    return output;
  }
  private getValueFromPath(obj: any, path: string) {
  return path.split('.').reduce((acc, key) => acc?.[key], obj);
}

}
