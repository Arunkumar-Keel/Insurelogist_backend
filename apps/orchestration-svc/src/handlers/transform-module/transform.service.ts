import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import {
  parseInput,
  validateRequiredFields,
} from "../transform/schema.handler";
import { getValue, normalizeFieldPath } from "../transform/path-utils";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { validateDataType } from "../transform/datatype.handler";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";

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
    internalData = {
  "CorrelationId": "CORR-123456",
  "BusinessType": "New Business",
  "DealId": "DEAL-001",

  "VehicleMakeCode": 101,
  "VehicleModelCode": 202,
  "RTOLocationCode": 9009,

  "ExShowRoomPrice": 1000000,
  "ManufacturingYear": 2023,
  "DeliveryOrRegistrationDate": "2025-01-01"
}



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

    //  fetch dataDirection info
    const keyName = await this.getApiEngineKeyValueStoreKeyName(
      mappings.dataDirection
    );
    const categoryIds = keyName.items.map((i) => i.categoryId);
    const categories = await Promise.all(
      categoryIds.map((id) => this.getApiEngineKeyValueCategory(id))
    );
    console.log(categories,"categories")
    // const dataDirectionCategory = categories.find(
    //   (c) => c.categoryName === "DataDirection"
    // );
//     if (!dataDirectionCategory) {
//   throw new Error('DataDirection category not found');
// }


const dataDirectionItem = keyName.items.find(
  (item) =>
    item.keyName?.toLowerCase() === mappings.dataDirection.toLowerCase() ||
    item.code?.toLowerCase() === mappings.dataDirection.toLowerCase()
);

if (!dataDirectionItem) {
  throw new Error(
    `DataDirection item not found for value: ${mappings.dataDirection}`
  );
}

const dataDirectionId = dataDirectionItem.id;




    //  fetch field mappings and field dictionaries
    const mappingRes = await this.getFieldMapping(
      mappings.iRegistryId,
      mappings.apiCategoryId,
      dataDirectionId
    );
    const fieldDicts = await Promise.all(
      mappingRes.items.map((i) => this.getFieldDictionary(i.fieldId))
    );

    //  apply mappings via MappingHandler
    const output = await this.mappingHandler.applyMappings(
      internalData,
      mappingRes.items,
      fieldDicts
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
