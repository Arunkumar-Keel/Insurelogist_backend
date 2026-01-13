import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import {
  parseInput,
  validateRequiredFields,
} from "../transform/schema.handler";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { ResponseFactory } from "@app/shared";
import { getValue } from "../transform/utils/path-utils";
import { validateDataType } from "../transform/utils/datatype.handler";

@Injectable()
export class TransformService {
  private mappingHandler: MappingHandler;

  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService
  ) {
    this.mappingHandler = new MappingHandler(this.dataTransformer, this.grpc);
  }

  /* =======================
        GRPC FETCH METHODS
  ======================== */

  async getFieldDictionary(id: string) {
    return this.grpc.verify(
      "api_engine",
      "getFieldDictionary",
      { id },
      "FieldDictionary",
      { returnData: true }
    );
  }

  async getTransformFn(id: string) {
    return this.grpc.verify(
      "api_engine",
      "getTransformFnDictionary",
      { id },
      "TransformFnDictionary",
      { returnData: true }
    );
  }

  async getFieldMapping(
    iRegistryId: string,
    apiCategoryId: string,
    dataDirectionId: string
  ) {
    return this.grpc.verify(
      "api_engine",
      "getFieldMap",
      { iRegistryId, apiCategoryId, dataDirectionId },
      "getFieldMapping",
      { returnData: true }
    );
  }

  async getApiEngineKeyValueStore(id: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueStore",
      { id },
      "getApiEngineKeyValueStore",
      { returnData: true }
    );
  }

  async getApiEngineKeyValueStoreKeyName(keyName: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueStoreKeyName",
      { keyName },
      "getApiEngineKeyValueStoreKeyName",
      { returnData: true }
    );
  }

  async getApiEngineKeyValueCategory(id: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueCategory",
      { id },
      "getApiEngineKeyValueCategory",
      { returnData: true }
    );
  }

  async getSchemaResponse(requestSchemaId: string, apiCategoryId: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiSchema",
      { requestSchemaId, apiCategoryId },
      "apiOperation",
      { returnData: true }
    );
  }

  async getApiSchemaResponse(responseSchemaId: string, apiCategoryId: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiSchemaResponse",
      { responseSchemaId, apiCategoryId },
      "apiOperation",
      { returnData: true }
    );
  }

  async getSchema(id: string) {
    const schema = await this.grpc.verify(
      "api_engine",
      "GetSchema",
      { id },
      "schema",
      { returnData: true }
    );
    if (schema?.jsonSchema && typeof schema.jsonSchema === "string") {
      schema.jsonSchema = JSON.parse(schema.jsonSchema);
    }
    return schema;
  }

  /* =======================
        TRANSFORM FUNCTION
  ======================== */

  async transformData(internalData: any, mappings: any) {
    //     internalData = {
    //   "CorrelationId": "CORR-123456",
    //   "BusinessType": "New Business",
    //   "DealId": "DEAL-001",

    //   "MakeId": "01726330-4527-429e-a8d6-77f78f36ba2a",
    //   "ModelId": "4c6748f0-cac3-4352-a9c7-931420a41afc",
    //   "VariantId":"06bf9bfb-f0dd-4d45-835f-b3a836f58969",
    //   "RTOLocationId": "001a6957-0dbd-4a93-a7fd-497efc2de10f",

    //   "ExShowRoomPrice": 1000000,
    //   "ManufacturingYear": 2023,
    //   "DeliveryOrRegistrationDate": "2025-01-01"
    // }



//     internalData = `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
//   <soap:Body>
//     <CustomerResponse>
//       <internalData>
//         <CorrelationId>CORR-123456</CorrelationId>
//         <BusinessType>New Business</BusinessType>
//         <DealId>DEAL-001</DealId>

//         <MakeId>01726330-4527-429e-a8d6-77f78f36ba2a</MakeId>
//         <ModelId>4c6748f0-cac3-4352-a9c7-931420a41afc</ModelId>
//         <VariantId>06bf9bfb-f0dd-4d45-835f-b3a836f58969</VariantId>
//         <RTOLocationId>001a6957-0dbd-4a93-a7fd-497efc2de10f</RTOLocationId>

//         <ExShowRoomPrice>1000000</ExShowRoomPrice>
//         <ManufacturingYear>2023</ManufacturingYear>
//         <DeliveryOrRegistrationDate>2025-01-01</DeliveryOrRegistrationDate>
//       </internalData>
//     </CustomerResponse>
//   </soap:Body>
// </soap:Envelope>

//     `
    // Use real incoming internalData in prod; here we assume it's passed in
    // Parse SOAP if required and validate required fields

    internalData = parseInput(internalData);

    //  get schema id based on request/response
    let schemaId: string;
    if (mappings.dataDirection === "request") {
      const schemaRes = await this.getSchemaResponse(
        mappings.requestSchemaId,
        mappings.apiCategoryId
      );
      schemaId = schemaRes?.requestSchemaId || mappings.requestSchemaId;
    } else {
      const schemaRes = await this.getSchemaResponse(
        mappings.responseSchemaId,
        mappings.apiCategoryId
      );
      schemaId = schemaRes?.responseSchemaId || mappings.responseSchemaId;
    }

    //  fetch schema
    const schema = await this.getSchema(schemaId);

    //  validate required fields
    validateRequiredFields(schema, internalData);

    const directionKey =
      mappings.dataDirection === "request" ? "Inbound" : "Outbound";

    const keyName = await this.getApiEngineKeyValueStoreKeyName(directionKey);

    const categoryIds = keyName.items.map((i) => i.categoryId);
    const categories = await Promise.all(
      categoryIds.map((id) => this.getApiEngineKeyValueCategory(id))
    );

    // const dataDirectionCategory = categories.find(
    //   (c) => c.categoryName.replace(/\s+/g, '').toLowerCase() === 'datadirection'
    // );
    // if (!dataDirectionCategory) {
    //   return ResponseFactory.notFound('DataDirection category not found');
    // }
const dataDirectionCategory = categories.find(
  (c) => c.code === 'DA_DI_007'
);

if (!dataDirectionCategory) {
  return ResponseFactory.notFound('DataDirection category not found');
}
const DIRECTION_CODE_MAP = {
  request: 'INBOUND',
  response: 'OUTBOUND',
};

   const dataDirectionItem = keyName.items.find(
  (item) =>
    item.categoryId === dataDirectionCategory.id &&
    item.code === DIRECTION_CODE_MAP[mappings.dataDirection]
);

if (!dataDirectionItem) {
  return ResponseFactory.notFound(
    `DataDirection item not found for ${mappings.dataDirection}`
  );
}


    const dataDirectionId = dataDirectionItem.id;

    //  fetch field mappings and field dictionaries
    const mappingRes = await this.getFieldMapping(
      mappings.iRegistryId,
      mappings.apiCategoryId,
      dataDirectionId
    );
    const mappingsWithFieldId = mappingRes.items.filter(item => item.fieldId);
    const mappingsWithoutFieldId = mappingRes.items.filter(item => !item.fieldId);

    // Fetch field dictionaries only for mappings WITH fieldId
    const fieldDicts = await Promise.all(
      mappingsWithFieldId.map(item => {
        if (item.fieldId) {
          return this.getFieldDictionary(item.fieldId);
        }
        return null;
      }).filter(Boolean) // Remove null entries
    );

    //  apply mappings via MappingHandler
    const output = await this.mappingHandler.applyMappings(
      internalData,
      mappingRes.items,
      fieldDicts,
      schema
    );

    //  validate data types for all fields (optional extra)
    for (const fd of fieldDicts) {
      if (!fd.dataTypeId) continue;
      const val = getValue(output, fd.name);
      const kv = await this.getApiEngineKeyValueStore(fd.dataTypeId);
      const typeName = kv?.keyName;
      if (typeName && !validateDataType(val, typeName)) {
        // nullify invalid datatype
        const parts = fd.name.split(".");
        let current = output;
        for (let i = 0; i < parts.length - 1; i++) {
          current = current[parts[i]];
        }
        current[parts[parts.length - 1]] = null;
      }
    }
    console.log("FINAL OUTPUT:", output);
    return output;
  }
}
