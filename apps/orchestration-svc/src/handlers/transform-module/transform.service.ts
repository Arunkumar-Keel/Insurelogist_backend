import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import {
  parseInput,
} from "../transform/schema.handler";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { ValidationHandler } from "../validation-handler/validation.handler";

/* ======= TYPES ======= */
interface SchemaResponse {
  requestSchemaId?: string;
  responseSchemaId?: string;
}

interface KeyValueStoreItem {
  id: string;
  code: string;
  categoryId: string;
}

interface KeyValueStoreResponse {
  items: KeyValueStoreItem[];
}

interface FieldMapping {
  fieldId?: string;
  name?: string;
  [key: string]: any;
}

interface FieldDictionary {
  id: string;
  name: string;
  dataTypeId?: string;
  [key: string]: any;
}

interface SafeError {
  stage: string;
  fieldPath: string;
  message: string;
  value: any;
}

@Injectable()
export class TransformService {
  private mappingHandler: MappingHandler;

  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService,
    private readonly validator: ValidationHandler
  ) {
    this.mappingHandler = new MappingHandler(
      this.dataTransformer,
      this.grpc,
      this.validator
    );
  }

  /* =======================
        SAFE CALL WRAPPER
  ======================== */
  private async safeCall<T>(
    fn: () => Promise<T>,
    stage: string,
    value?: any
  ): Promise<T | SafeError> {
    try {
      const res = await fn();
      if (!res) {
        return {
          stage,
          fieldPath: "",
          message: `Invalid ${stage.toLowerCase()}`,
          value: value ?? null,
        };
      }
      return res;
    } catch (err: any) {
      return {
        stage,
        fieldPath: "",
        message: `Error at ${stage.toLowerCase()}: ${err?.message || "unknown"}`,
        value: value ?? null,
      };
    }
  }

  /* =======================
        GRPC FETCH METHODS
  ======================== */
  private async getSchema(id: string) {
    return this.grpc.verify(
      "api_engine",
      "GetSchema",
      { id },
      "schema",
      { returnData: true }
    );
  }

  private async getFieldDictionary(id: string) {
    return this.grpc.verify(
      "api_engine",
      "getFieldDictionary",
      { id },
      "FieldDictionary",
      { returnData: true }
    );
  }

  private async getFieldMapping(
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

  private async getApiEngineKeyValueStore(id: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueStore",
      { id },
      "getApiEngineKeyValueStore",
      { returnData: true }
    );
  }

  private async getApiEngineKeyValueStoreKeyName(keyName: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueStoreKeyName",
      { keyName },
      "getApiEngineKeyValueStoreKeyName",
      { returnData: true }
    );
  }

  private async getApiEngineKeyValueCategory(id: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueCategory",
      { id },
      "getApiEngineKeyValueCategory",
      { returnData: true }
    );
  }

  private async getSchemaResponse(requestSchemaId: string, apiCategoryId: string) {
    return this.grpc.verify(
      "api_engine",
      "getApiSchema",
      { requestSchemaId, apiCategoryId },
      "apiOperation",
      { returnData: true }
    );
  }

  /* =======================
        TRANSFORM FUNCTION
  ======================== */
  async transformData(internalData: any, mappings: any) {
  //       internalData = {
  //   "Uid": "CORR-123456",
  //   "VendorCode": "Webnew",
  //   "VendorUserId": "webagg",
  //   "PolicyHeader": {
  //     "PolicyStartDate": "30/12/2026",
  //     "PolicyEndDate": "29/12/2029",
  //     "AgentCode": "60001464",
  //     "BranchCode": "10",
  //     "MajorClass": "MOT",
  //     "ContractType": "P13",
  //     "METHOD": "ENQ",
  //     "PolicyIssueType": "I",
  //     "PolicyNo": "",
  //     "ClientID": "",
  //     "ReceiptNo":1
  //   },
  // "Vehicle": {
  //     "TypeOfVehicle": "car",
  //     "VehicleClass": "private",
  //     "RTOCode": "DL01",
  //     "Make": "01726330-4527-429e-a8d6-77f78f36ba2a",
  //     "ModelCode": "4c6748f0-cac3-4352-a9c7-931420a41afc",
  //     "RegistrationNo": "",
  //     "RegistrationDate": "30/12/2024",
  //     "ManufacturingYear": "2024",
  //     "FuelType": "D"
  //   }
  
      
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
//     internalData=
//     {
//   "Root": {
//     "Uid": "86519619186768875",
//     "VendorCode": "Webagg",
//     "VendorUserId": "Webagg",
//     "PolicyHeader": {
//       "PolicyStartDate": "28/03/2025",
//       "PolicyEndDate": "27/03/2026",
//       "AgentCode": "60001464",
//       "BranchCode": "10",
//       "MajorClass": "MOT",
//       "ContractType": "FCV",
//       "METHOD": "ENQ",
//       "PolicyIssueType": "I",
//       "PolicyNo": "",
//       "ClientID": "",
//       "ReceiptNo": ""
//     },
//     "POS_MISP": {
//       "Type": "",
//       "PanNo": ""
//     },
//     "Client": {
//       "ClientCategory": "",
//       "ClientType": "I",
//       "CreationType": "C",
//       "Salutation": "",
//       "FirstName": "",
//       "LastName": "",
//       "DOB": "",
//       "Gender": "",
//       "MaritalStatus": "",
//       "Occupation": "",
//       "PANNo": "",
//       "GSTIN": "",
//       "AadharNo": "",
//       "EIANo": "",
//       "CKYCNo": "",
//       "CKYCRefNo": "",
//       "Address1": {
//         "AddrLine1": "",
//         "AddrLine2": "",
//         "Landmark": "",
//         "Pincode": "",
//         "City": "",
//         "State": "",
//         "Country": "",
//         "AddressType": "",
//         "HomeTelNo": "",
//         "OfficeTelNo": "",
//         "FAXNO": "",
//         "MobileNo": "",
//         "EmailAddr": ""
//       },
//       "Address2": {
//         "AddrLine1": "",
//         "AddrLine2": "",
//         "AddrLine3": "",
//         "Landmark": "",
//         "Pincode": "",
//         "City": "",
//         "State": "",
//         "Country": "",
//         "AddressType": "",
//         "HomeTelNo": "",
//         "OfficeTelNo": "",
//         "FAXNO": "",
//         "MobileNo": "",
//         "EmailAddr": ""
//       },
//       "VIPFlag": "N",
//       "VIPCategory": ""
//     },
//     "Receipt": {
//       "UniqueTranKey": "",
//       "CheckType": "",
//       "BSBCode": "",
//       "TransactionDate": "",
//       "ReceiptType": "",
//       "Amount": "",
//       "TCSAmount": "",
//       "TranRefNo": "",
//       "TranRefNoDate": "",
//       "PGType": ""
//     },
//     "Risk": {
//       "RiskType": "FPC",
//       "Zone": "A",
//       "Cover": "CO",
//       "Vehicle": {
//         "TypeOfVehicle": "",
//         "VehicleClass": "CB",
//         "RTOCode": "MH07",
//         "Make": "BAJAJ AUTO",
//         "ModelCode": "BA0275",
//         "RegistrationNo": "",
//         "RegistrationDate": "27/03/2025",
//         "ManufacturingYear": "2025",
//         "FuelType": "L",
//         "CNGOrLPG": {
//           "InbuiltKit": "Y",
//           "IVDOfCNGOrLPG": ""
//         },
//         "EngineNo": "",
//         "ChassiNo": "",
//         "CubicCapacity": "200",
//         "SeatingCapacity": "4",
//         "IDV": "0",
//         "GrossWeigh": "698",
//         "CarriageCapacityFlag": "",
//         "ValidPUC": "N",
//         "TrailerTowedBy": "",
//         "TrailerRegNo": "",
//         "NoOfTrailer": "",
//         "TrailerValLimPaxIDVDays": "",
//         "TrailerChassisNo": "",
//         "TrailerMfgYear": "",
//         "SchoolBusFlag": "",
//         "BancaSegment": ""
//       },
//       "InterestParty": {
//         "Code": "",
//         "BankName": ""
//       },
//       "AdditionalBenefit": {
//         "Discount": "",
//         "ElectricalAccessoriesValues": "10000",
//         "NonElectricalAccessoriesValues": "10000",
//         "FibreGlassTank": "",
//         "GeographicalArea": "",
//         "PACoverForUnnamedPassengers": "",
//         "LegalLiabilitytoPaidDriver": "1",
//         "LegalLiabilityForOtherEmployees": "",
//         "LegalLiabilityForNonFarePayingPassengers": "",
//         "UseForHandicap": "",
//         "AntiThiefDevice": "",
//         "NCB": "0",
//         "RestrictedTPPD": "",
//         "PrivateCommercialUsage": "",
//         "CPAYear": "",
//         "CPADisc": "",
//         "IMT23": "",
//         "CPAReq": "Y",
//         "CPA": {
//           "CPANomName": "Dummy Name",
//           "CPANomAge": "30",
//           "CPANomAgeDet": "Y",
//           "CPANomPerc": "100",
//           "CPARelation": "SPOU",
//           "CPAAppointeeName": "Dummy Name",
//           "CPAAppointeRel": "WIFE"
//         },
//         "NPAReq": "",
//         "NPA": {
//           "NPAName": "",
//           "NPALimit": "",
//           "NPANomName": "",
//           "NPANomAge": "",
//           "NPANomAgeDet": "",
//           "NPARel": "",
//           "NPAAppinteeName": "",
//           "NPAAppinteeRel": ""
//         },
//         "ExistingPACover": "N",
//         "PA": {
//           "InsurerName": "",
//           "ExistingPAPolicyNo": "",
//           "ExistingPASumInsured": "",
//           "AlternatePolicyExpiryDate": "",
//           "ValidLicense": ""
//         },
//         "ZIMT34ID": ""
//       },
//       "AddonReq": "",
//       "Addon": {
//         "CoverCode": ""
//       },
//       "PreviousTPInsDtls": {
//         "PreviousInsurer": "",
//         "TPPolicyNumber": "",
//         "TPPolicyEffdate": "",
//         "TPPolicyExpiryDate": ""
//       },
//       "PreviousInsDtls": {
//         "UsedCar": "N",
//         "UsedCarList": {
//           "PurchaseDate": "",
//           "InspectionRptNo": "",
//           "InspectionDt": ""
//         },
//         "RollOver": "N",
//         "RollOverList": {
//           "PolicyNo": "",
//           "InsuredName": "",
//           "PreviousPolExpDt": "",
//           "ClientCode": "",
//           "Address1": "",
//           "Address2": "",
//           "Address3": "",
//           "Address4": "",
//           "Address5": "",
//           "PinCode": "400002",
//           "InspectionRptNo": "",
//           "InspectionDt": "",
//           "NCBDeclartion": "",
//           "ClaimInExpiringPolicy": "",
//           "NCBInExpiringPolicy": "",
//           "PreviousPolStartDt": "",
//           "TypeOfDoc": "",
//           "NoOfClaims": ""
//         },
//         "NewVehicle": "Y",
//         "NewVehicleList": {
//           "InspectionRptNo": "",
//           "InspectionDt": ""
//         }
//       },
//       "ZLLOTFLG": "",
//       "GARAGE": "",
//       "ZREFRA": "",
//       "ZREFRB": "",
//       "ZIDVBODY": "",
//       "COVERNT": "",
//       "CNTISS": "",
//       "ZCVNTIME": "",
//       "AddressSeqNo": ""
//     }
//   }
// }

    console.log(internalData,"nbnbbhbhb")
    const schemaRes = await this.safeCall<SchemaResponse>(
      () =>
        mappings.dataDirection === "request"
          ? this.getSchemaResponse(mappings.requestSchemaId, mappings.apiCategoryId)
          : this.grpc.verify(
            "api_engine",
            "getApiSchemaResponse",
            { responseSchemaId: mappings.responseSchemaId, apiCategoryId: mappings.apiCategoryId },
            "apiOperation",
            { returnData: true }
          ),
      "SCHEMA",
      mappings.dataDirection === "request" ? mappings.requestSchemaId : mappings.responseSchemaId
    );
    console.log(schemaRes,"nbnbbhbhb")

    if ("stage" in schemaRes) return schemaRes;

    const schemaId =
      mappings.dataDirection === "request"
        ? schemaRes.requestSchemaId || mappings.requestSchemaId
        : schemaRes.responseSchemaId || mappings.responseSchemaId;

    const schema = await this.safeCall<any>(() => this.getSchema(schemaId), "SCHEMA", schemaId);
    if ("stage" in schema) return schema;

    if (schema?.jsonSchema && typeof schema.jsonSchema === "string") {
      schema.jsonSchema = JSON.parse(schema.jsonSchema);
    }



    // validateRequiredFields(schema, internalData,);

    const directionKey = mappings.dataDirection === "request" ? "Inbound" : "Outbound";
    const keyName = await this.safeCall<KeyValueStoreResponse>(
      () => this.getApiEngineKeyValueStoreKeyName(directionKey),
      "DATADIRECTION",
      directionKey
    );
    if ("stage" in keyName) return keyName;

    const categoryIds = keyName.items?.map((i) => i.categoryId) || [];
    const categories = await Promise.all(
      categoryIds.map((id) => this.safeCall(() => this.getApiEngineKeyValueCategory(id), "CATEGORY", id))
    );

    const dataDirectionCategory = categories.find((c: any) => c?.code === "DA_DI_007");
    if (!dataDirectionCategory) {
      return {
        stage: "DATADIRECTION",
        fieldPath: "",
        message: "DataDirection category not found",
        value: directionKey,
      };
    }

    const DIRECTION_CODE_MAP = { request: "INBOUND", response: "OUTBOUND" };
    const dataDirectionItem = keyName.items.find(
      (item) =>
        item.categoryId === dataDirectionCategory.id &&
        item.code === DIRECTION_CODE_MAP[mappings.dataDirection]
    );
    if (!dataDirectionItem) {
      return {
        stage: "DATADIRECTION",
        fieldPath: "",
        message: `DataDirection item not found for ${mappings.dataDirection}`,
        value: directionKey,
      };
    }

    const mappingRes = await this.safeCall<{ items: FieldMapping[] }>(
      () => this.getFieldMapping(mappings.iRegistryId, mappings.apiCategoryId, dataDirectionItem.id),
      "MAPPING",
      dataDirectionItem.id
    );
    if ("stage" in mappingRes || !mappingRes.items?.length) return mappingRes;
    const mappingsWithFieldId = mappingRes.items.filter((item) => item.fieldId);

    const fieldDicts: FieldDictionary[] = (
      await Promise.all(
        mappingsWithFieldId.map((i) =>
          this.safeCall<FieldDictionary>(() => this.getFieldDictionary(i.fieldId!), "FIELD", i.fieldId)
        )
      )
    ).filter((f) => f && !("stage" in f)) as FieldDictionary[];

    let output = await this.mappingHandler.applyMappings(internalData, mappingRes.items,fieldDicts, schema);

    // for (const fd of fieldDicts) {
    //   if (!fd.dataTypeId) continue;
    //   const val = getValue(output, fd.name);

    //   const kv = await this.safeCall<any>(
    //     () => this.getApiEngineKeyValueStore(fd.dataTypeId!),
    //     "DATATYPE",
    //     fd.name
    //   );

    //   if ("stage" in kv) continue;

    //   const typeName = kv?.keyName;
    //   if (typeName && !validateDataType(val, typeName)) {
    //     const parts = fd.name.split(".");
    //     let current = output;
    //     for (let i = 0; i < parts.length - 1; i++) current = current[parts[i]] ?? {};
    //     current[parts[parts.length - 1]] = null;
    //   }
    // }
    console.log("FINAL OUTPUT:", output);

    return output;
  }
}
