import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import {
  parseInput,
  validateRequiredFields,
} from "../transform/schema.handler";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { ValidationHandler } from "../validation-handler/validation.handler";
import moment from "moment"
import { json } from "stream/consumers";
import { log } from "@grpc/grpc-js/build/src/logging";
/* ======= TYPES ======= */
interface SchemaResponse {
  requestSchemaId?: string;
  responseSchemaId?: string;
}

interface SchemaOverlayResponse {
  baseSchemaId?: string;
  iRegistryId?: string;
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
    private readonly validator: ValidationHandler,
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

  private async getInsurerRegistry(id: string) {
    return this.grpc.verify(
      "api_engine",
      "GetInsurerRegistry",
      { id },
      "InsurerRegistry",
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




  private async getSchemaOverlay(
    baseSchemaId: string,
    iRegistryId: string
  ) {
    return this.grpc.verify(
      "api_engine",
      "GetSchemaOverlayTransform",
      { baseSchemaId, iRegistryId },
      "schemaOverlay",
      { returnData: true }
    );
  }

  private async getgeneralkeyvaluestore(id: string) {
    return this.grpc.verify(
      "masters",
      "GetGeneralKeyValueStore",
      { id },
      "general product",
      { returnData: true }
    );
  }
  // private async getinsurerkeyvaluestore(id: string) {
  //   return this.grpc.verify(
  //     "masters",
  //     "GetKeyValueStore",
  //     { id },
  //     "motor product",
  //     { returnData: true }
  //   );
  // }
  private async getInsurerKeyValueStore(policyTypeId: string, gInsurerId: string) {
    return this.grpc.verify(
      "motor_insurer",
      "GetInsurerKeyValueByPolicy",
      { baseKvsId: policyTypeId, gInsurerId },
      "insurer product",
      { returnData: true }
    );
  }


  private async getInsurerVariant(variantId: string, gInsurerId: string) {
    return this.grpc.verify(
      "motor_insurer",
      "GetInsurerVariantByInsurer",
      { variantId, gInsurerId },
      "insurer Variant",
      { returnData: true }
    );
  }

  private async getcategory(categoryId: string) {
    return this.grpc.verify(
      "masters",
      "getGeneralKeyValueStoreCategory",
      { categoryId },
      "key value store",
      { returnData: true }
    );
  }

  private async getRcVehicle(registrationNo: string) {
    return this.grpc.verify(
      "insurelogist",
      "GetRcVehicle",
      { registrationNo },
      "RcVehicle",
      { returnData: true }
    );
  }

  private async getInsurerBodyType(iBodyTypeId: string, gInsurerId: string) {
    return this.grpc.verify(
      "motor_insurer",
      "GetInsurerBodyType",
      { id: iBodyTypeId, gInsurerId },
      "insurer Body Type",
      { returnData: true }
    );
  }

  private async getPreviousInsurer(prevInsurerId: string) {
    return this.grpc.verify(
      "masters",
      "GetInsurer",
      { id: prevInsurerId },
      "previous insurer master",
      { returnData: true }
    );
  }
  // ===================== BUILD NESTED OVERLAY =====================
  private buildNestedOverlay(flatOrder: Record<string, string[]>): any {
    const result: any = {};

    for (const path of Object.keys(flatOrder)) {
      const keys = path.split(".");
      let current = result;

      keys.forEach((key, index) => {
        if (!current[key]) {
          current[key] = {};
        }

        if (index === keys.length - 1) {
          // Final node → attach __order array
          current[key].__order = flatOrder[path];
        } else {
          current = current[key];
        }
      });
    }

    return result;
  }



  // ===================== REORDER FUNCTION =====================
  private reorderByOverlay(data: any, template: any): any {
    if (!data || typeof data !== "object") return data;

    if (Array.isArray(data)) {
      return data.map((item) =>
        this.reorderByOverlay(item, template)
      );
    }

    const ordered: any = {};
    const orderKeys: string[] = template?.__order || [];

    //  Apply overlay order first
    for (const key of orderKeys) {
      if (data.hasOwnProperty(key)) {
        ordered[key] = this.reorderByOverlay(
          data[key],
          template?.[key] || {}
        );
      }
    }

    //  Append remaining keys
    for (const key of Object.keys(data)) {
      if (!ordered.hasOwnProperty(key)) {
        ordered[key] = this.reorderByOverlay(
          data[key],
          template?.[key] || {}
        );
      }
    }

    return ordered;
  }




  /* =======================
        POLICY DATE HELPERS
  ======================== */
  private getPolicyDates(years: number, tpExpiryDate?: string) {
    const startDate = tpExpiryDate
      ? moment(tpExpiryDate, "DD-MM-YYYY").add(1, "days")
      : moment();

    const policyStartDate = startDate.format("DD/MM/YYYY");
    const policyEndDate = startDate.clone().add(years, "years").subtract(1, "days").format("DD/MM/YYYY");

    return { PolicyStartDate: policyStartDate, PolicyEndDate: policyEndDate };
  }

  private calculateOneYrPolicyDates(tpExpiryDate?: string) {
    return this.getPolicyDates(1, tpExpiryDate);
  }

  private calculateThreeYrPolicyDates(tpExpiryDate?: string) {
    return this.getPolicyDates(3, tpExpiryDate);
  }

  private calculateFiveYrPolicyDates(tpExpiryDate?: string) {
    return this.getPolicyDates(5, tpExpiryDate);
  }



  /* =======================
        TRANSFORM FUNCTION
  ======================== */
  async transformData(internalData: any, mappings: any) {
    
    console.log(JSON.stringify(internalData, null, 2), "jnnjjnjj")
    const vehicleNo = internalData?.registrationNo;
    if (internalData.RollOver === "Y" && internalData.prevInsurerId) {
      await this.getPreviousInsurer(internalData.prevInsurerId);
    }
    if (vehicleNo) {
      const rcVehicle = await this.safeCall<any>(
        () => this.getRcVehicle(vehicleNo),
        "RC_FETCH",
        vehicleNo
      );
      if (!("stage" in rcVehicle) && rcVehicle?.registrationDate) {

        internalData.registrationDate = rcVehicle.registrationDate
        internalData.engineNumber = rcVehicle.engineNumber;
        internalData.chassisNumber = rcVehicle.chassisNumber;
        internalData.manufactureYear = rcVehicle.manufactureYear;
        internalData.fuelType = rcVehicle.fuelDescription;
      }
    }
    let insurer = await this.getInsurerRegistry(mappings.iRegistryId)
    let gInsurerId = insurer?.insurerRegistry?.gInsurerId
    // let variant = await this.getInsurerVariant(internalData?.variantId, gInsurerId)
    let variant: any = null;

    if (internalData?.variantId && gInsurerId) {
      variant = await this.getInsurerVariant(
        internalData.variantId,
        gInsurerId
      );
      console.log(variant, "variantvariantvariantvariant")
    }
    const v = variant?.variant;

    if (v) {
      internalData.manufactureYear = v.launchYear ?? internalData.manufactureYear ?? null;
      internalData.fuelType = v.iFuelTypeCode ?? internalData.fuelType ?? null;

      internalData.CubicCapacity = v.engineCapacity ?? 0;
      internalData.SeatingCapacity = v.seatCapacity ?? 0;
      internalData.CarryingCapacity = v.carryingCapacity ?? 0;
    }

    // engine & chassis cannot come from variant
    internalData.engineNumber = internalData.engineNumber || null;
    internalData.chassisNumber = internalData.chassisNumber || null;
    internalData.idv = internalData?.idv ?? 0;
    // let bodyType = await this.getInsurerBodyType(variant?.variant?.iBodyTypeId, variant?.variant?.gInsurerId)
    // let bodytypecode = bodyType?.code
    let bodytypecode: string | null = null;

    if (variant?.variant?.iBodyTypeId && variant?.variant?.gInsurerId) {
      const bodyType = await this.safeCall<any>(
        () =>
          this.getInsurerBodyType(
            variant.variant.iBodyTypeId,
            variant.variant.gInsurerId
          ),
        "INSURER_BODY_TYPE",
        variant.variant.iBodyTypeId
      );
      console.log(bodyType, "bodyType")
      if (!("stage" in bodyType)) {
        bodytypecode = bodyType?.code || null;
      }
    }
    // let cover = await this.getInsurerKeyValueStore(internalData?.policyTypeId, gInsurerId)
    // const coverCode = cover?.code;
    let coverCode: string | null = null;

    if (internalData?.policyTypeId && gInsurerId) {
      const coverRes = await this.safeCall<{ code?: string }>(
        () =>
          this.getInsurerKeyValueStore(
            internalData.policyTypeId,
            gInsurerId
          ),
        "INSURER_COVER",
        internalData.policyTypeId
      );

      if (!("stage" in coverRes)) {
        coverCode = coverRes?.code || null;
      }
    }
    let businessKeyName: string | null = null;

    if (internalData?.businessTypeId && gInsurerId) {
      const businessRes = await this.safeCall<{ keyName?: string }>(
        () =>
          this.getInsurerKeyValueStore(
            internalData.businessTypeId,
            gInsurerId
          ),
        "INSURER_BUSINESS",
        internalData.businessTypeId
      );

      if (!("stage" in businessRes)) {
        businessKeyName = businessRes?.keyName || null;
      }
    }



    let vehicleType: any = null;
    let vehicleclass: string | null = null;
    let vehicleTypeCode: string | null = null;

    if (internalData?.subproductid && gInsurerId) {
      const vehicleRes = await this.safeCall<any>(
        () =>
          this.getInsurerKeyValueStore(
            internalData.subproductid,
            gInsurerId
          ),
        "INSURER_VEHICLE_TYPE",
        internalData.subproductid
      );

      if (!("stage" in vehicleRes)) {
        vehicleType = vehicleRes;
        vehicleclass = vehicleRes?.keyName || null;
        vehicleTypeCode = vehicleRes?.code || null;
      }
    }


    let contractType;
    let riskType;
    let policyDates;
    let cpaYear;

    if (vehicleTypeCode === 'O' && coverCode === 'CO') {
      if (businessKeyName === 'New Business') {
        policyDates = this.calculateThreeYrPolicyDates(internalData?.tpExpiryDate);
        contractType = 'P13';
        riskType = 'F13';
        cpaYear = 3;
      } else {
        policyDates = this.calculateOneYrPolicyDates(internalData?.tpExpiryDate);
        contractType = 'PPV';
        riskType = 'FPV';
        cpaYear = 1;
      }
    } else if (vehicleTypeCode === 'O' && coverCode === 'LO') {
      policyDates = this.calculateOneYrPolicyDates(internalData?.tpExpiryDate);
      contractType = 'PPV';
      riskType = 'FPV';
      cpaYear = 1;
    } else if (vehicleTypeCode === 'O' && coverCode === 'OD') {
      policyDates = this.calculateOneYrPolicyDates(internalData?.odExpiryDate);
      contractType = 'PVO';
      riskType = 'FVO';
      cpaYear = 1;
    } else if (vehicleTypeCode === 'T' && coverCode === 'CO') {
      if (businessKeyName === 'New Business') {
        policyDates = this.calculateFiveYrPolicyDates(internalData?.tpExpiryDate);
        contractType = 'P15';
        riskType = 'F15';
        cpaYear = 5;
      } else {
        policyDates = this.calculateOneYrPolicyDates(internalData?.tpExpiryDate);
        contractType = 'PTW';
        riskType = 'FTW';
        cpaYear = 5;
      }
    } else if (vehicleType === 'T' && coverCode === 'LO') {
      policyDates = this.calculateOneYrPolicyDates(internalData?.tpExpiryDate);
      contractType = 'PTW';
      riskType = 'FTW';
      cpaYear = 5;
    } else if (vehicleType === 'T' && coverCode === 'OD') {
      policyDates = this.calculateOneYrPolicyDates(internalData?.odExpiryDate);
      contractType = 'PWO';
      riskType = 'TWO';
      cpaYear = 5;
    }
    internalData.contractTypeResolved = contractType;
    internalData.riskTypeResolved = riskType;
    internalData.cpaYear = cpaYear;
    internalData.PolicyStartDate = policyDates?.PolicyStartDate
    internalData.PolicyEndDate = policyDates?.PolicyEndDate
    internalData.bodyType = bodytypecode
    internalData.cover = coverCode
    internalData.CubicCapacity = variant?.variant?.engineCapacity || 0
    internalData.SeatingCapacity = variant?.variant?.seatCapacity || 0
    internalData.CarryingCapacity = variant?.variant?.carryingCapacity || 0
    const isNewBusiness = businessKeyName === "New Business";

// Only set RollOver/NewVehicle if it's not already defined in input
internalData.RollOver = internalData.RollOver ?? (isNewBusiness ? "N" : "Y");
internalData.NewVehicle = internalData.NewVehicle ?? (isNewBusiness ? "Y" : "N");
console.log("Received internalData:", JSON.stringify(internalData, null, 2));
if (internalData.RollOver === "Y") {
  const expiryDate = internalData.tpExpiryDate || internalData.odExpiryDate;
if (expiryDate) {
  // Let moment auto-detect the ISO format
  const mExp = moment(expiryDate); // YYYY-MM-DD works fine

  internalData.PreviousPolExpDt = mExp.format("DD/MM/YYYY");
  internalData.PreviousPolStartDt = mExp
    .clone()
    .subtract(1, "year")
    .add(1, "day")
    .format("DD/MM/YYYY");
}
console.log(internalData.PreviousPolExpDt,"internalData.PreviousPolExpDtinternalData.PreviousPolExpDt")
}   //   if (internalData.RollOver === "Y") {
    //   const expiryDate = internalData.tpExpiryDate || internalData.odExpiryDate;

    //   if (expiryDate) {
    //     internalData.PreviousPolExpDt = expiryDate;
    //     internalData.PreviousPolStartDt = moment(expiryDate, "DD/MM/YYYY")
    //       .subtract(1, "year")
    //       .add(1, "day")
    //       .format("DD/MM/YYYY");

    //     // === FIXED POLICY DATES ===
    //     const policyStart = moment(expiryDate, "DD/MM/YYYY").add(1, "day");
    //     const policyEnd = policyStart.clone().add(1, "year").subtract(1, "day");

    //     internalData.PolicyStartDate = policyStart.format("DD/MM/YYYY");
    //     internalData.PolicyEndDate = policyEnd.format("DD/MM/YYYY");
    //   }
   console.log(isNewBusiness,"isNewBusinessisNewBusiness")
    // }
    const isCpaApplicable = cpaYear && cpaYear > 0;
    internalData.CPAReq = isCpaApplicable ? "Y" : "N";


    // Example ValidPUC logic
    internalData.ValidPUC = businessKeyName === 'New Business' ? 'N' : 'Y'
    const contextData = {
      ...internalData,
      gInsurerId,
    };
    // // Attach computed fields to output
    // output.policyDates = policyDates;
    // output.contractType = contractType;
    // output.riskType = riskType;
    // output.cpaYear = cpaYear;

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
    let output = await this.mappingHandler.applyMappings(contextData, mappingRes.items, fieldDicts);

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
    if ("stage" in schemaRes) return schemaRes;
    const baseSchemaId =
      mappings.dataDirection === "request"
        ? schemaRes.requestSchemaId
        : schemaRes.responseSchemaId;
    const schemaOverlayRes = await this.safeCall<SchemaOverlayResponse>(
      () =>
        this.getSchemaOverlay(
          baseSchemaId!,
          mappings.iRegistryId
        ),
      "SCHEMA_OVERLAY",
      baseSchemaId
    ) as any;
    const overlayRaw = schemaOverlayRes?.overlaySchema;
    const overlayParsed = typeof overlayRaw === "string" ? JSON.parse(overlayRaw) : overlayRaw;
    if (overlayParsed?.order) {
      const nestedOrder = this.buildNestedOverlay(overlayParsed.order);
      output = this.reorderByOverlay(output, nestedOrder);
    }

    //  const schemaRes = await this.safeCall<SchemaResponse>(
    //       () =>
    //         mappings.dataDirection === "request"
    //           ? this.getSchemaResponse(mappings.requestSchemaId, mappings.apiCategoryId)
    //           : this.grpc.verify(
    //             "api_engine",
    //             "getApiSchemaResponse",
    //             { responseSchemaId: mappings.responseSchemaId, apiCategoryId: mappings.apiCategoryId },
    //             "apiOperation",
    //             { returnData: true }
    //           ),
    //       "SCHEMA",
    //       mappings.dataDirection === "request" ? mappings.requestSchemaId : mappings.responseSchemaId
    //     );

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



    validateRequiredFields(schema, output,);
    console.log("FINAL OUTPUT:\n", JSON.stringify(output, null, 2));

    return output;
  }




}
