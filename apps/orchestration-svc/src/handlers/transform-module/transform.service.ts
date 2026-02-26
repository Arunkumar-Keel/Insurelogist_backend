import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { ValidationHandler } from "../validation-handler/validation.handler";
import moment from "moment";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { getValue } from "../transform/utils/path-utils";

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

interface ArrayConfig {
  arrayPath: string;
  filters?: Record<string, any>;
  returnField?: string;
  outputField: string;
}

/* ======= STANDARD QUOTE RESPONSE TYPES ======= */
interface CoverageItem {
  coverCode: string;
  coverName: string;
  coverType: "ADDON" | "ADDITIONAL" | "OPTIONAL" | "DISCOUNT";
  premium: number | null;
  isApplicable: boolean;
  sumInsured?: number | null;
}

interface StandardQuoteResponse {
  insurerName: string;
  logo: string;
  quoteNumber: string;
  riskDetails: {
    registrationNo: string | null;
    make: string | null;
    model: string | null;
    variant: string | null;
    fuelType: string | null;
    cubicCapacity: number | null;
    seatingCapacity: number | null;
    carryingCapacity: number | null;
    bodyType: string | null;
    manufactureYear: string | null;
    registrationDate: string | null;
    engineNumber: string | null;
    chassisNumber: string | null;
    vehicleClass: string | null;
    vehicleTypeCode: string | null;
    insurerName: string | null;
    previousPolicNumber: string | null;
    previousInsurerName: string | null;
  };
  policyDetails: {
    businessType: string | null;
    policyType: string | null;
    contractType: string | null;
    riskType: string | null;
    policyStartDate: string | null;
    policyEndDate: string | null;
    previousPolicyStartDate: string | null;
    previousPolicyEndDate: string | null;
    lowerIdv: number | null;
    higherIdv: number | null;
    recommendedIdv: number | null;
    selectedIdv: number | null;
    ncbPercent: string | null;
    ncbAmount: number | null;
    cpaYear: number | null;
    cpaRequired: string | null;
    validPUC: string | null;
  };
  premium: {
    netODPremium: number | null;
    netTPPremium: number | null;
    basicODPremium: number | null;
    basicTPPremium: number | null;
    grossODPremium: number | null;
    grossTPPremium: number | null;
    addonPremium: number | null;
    discountAmount: number | null;
    sgst: number | null;
    cgst: number | null;
    igst: number | null;
    totalTax: number | null;
    totalPremium: number | null;
  };
  coverages: CoverageItem[];
}

@Injectable()
export class TransformService {
  private mappingHandler: MappingHandler;

  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService,
    private readonly validator: ValidationHandler,
    private readonly repo: RepositoryService,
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
    return this.grpc.verify("api_engine", "GetSchema", { id }, "schema", { returnData: true });
  }

  private async getInsurerRegistry(id: string) {
    return this.grpc.verify("api_engine", "GetInsurerRegistry", { id }, "InsurerRegistry", { returnData: true });
  }

  private async getFieldDictionary(id: string) {
    return this.grpc.verify("api_engine", "getFieldDictionary", { id }, "FieldDictionary", { returnData: true });
  }

  private async getFieldMapping(iRegistryId: string, apiCategoryId: string, dataDirectionId: string) {
    return this.grpc.verify("api_engine", "getFieldMap", { iRegistryId, apiCategoryId, dataDirectionId }, "getFieldMapping", { returnData: true });
  }

  private async getApiEngineKeyValueStoreKeyName(keyName: string) {
    return this.grpc.verify("api_engine", "getApiEngineKeyValueStoreKeyName", { keyName }, "getApiEngineKeyValueStoreKeyName", { returnData: true });
  }

  private async getApiEngineKeyValueCategory(id: string) {
    return this.grpc.verify("api_engine", "getApiEngineKeyValueCategory", { id }, "getApiEngineKeyValueCategory", { returnData: true });
  }

  private async getSchemaResponse(requestSchemaId: string, apiCategoryId: string) {
    return this.grpc.verify("api_engine", "getApiSchema", { requestSchemaId, apiCategoryId }, "apiOperation", { returnData: true });
  }

  private async getSchemaOverlay(baseSchemaId: string, iRegistryId: string) {
    return this.grpc.verify("api_engine", "GetSchemaOverlayTransform", { baseSchemaId, iRegistryId }, "schemaOverlay", { returnData: true });
  }

  private async getInsurerKeyValueStore(policyTypeId: string, gInsurerId: string) {
    return this.grpc.verify("motor_insurer", "GetInsurerKeyValueByPolicy", { baseKvsId: policyTypeId, gInsurerId }, "insurer product", { returnData: true });
  }

  private async getInsurerVariant(variantId: string, gInsurerId: string) {
    return this.grpc.verify("motor_insurer", "GetInsurerVariantByInsurer", { variantId, gInsurerId }, "insurer Variant", { returnData: true });
  }

  private async getInsurerBodyType(iBodyTypeId: string, gInsurerId: string) {
    return this.grpc.verify("motor_insurer", "GetInsurerBodyType", { id: iBodyTypeId, gInsurerId }, "insurer Body Type", { returnData: true });
  }

  private async getInsurerDetails(id: string) {
    return this.grpc.verify("masters", "GetInsurer", { id }, "insurer master", { returnData: true });
  }

  private async getPreviousInsurer(prevInsurerId: string) {
    return this.grpc.verify("masters", "GetInsurer", { id: prevInsurerId }, "previous insurer master", { returnData: true });
  }

  /* =======================
     BUILD NESTED OVERLAY
  ======================== */
  private buildNestedOverlay(flatOrder: Record<string, string[]>): any {
    const result: any = {};
    for (const path of Object.keys(flatOrder)) {
      const keys = path.split(".");
      let current = result;
      keys.forEach((key, index) => {
        if (!current[key]) current[key] = {};
        if (index === keys.length - 1) {
          current[key].__order = flatOrder[path];
        } else {
          current = current[key];
        }
      });
    }
    return result;
  }

  /* =======================
     REORDER BY OVERLAY
  ======================== */
  private reorderByOverlay(data: any, template: any): any {
    if (!data || typeof data !== "object") return data;
    if (Array.isArray(data)) {
      return data.map((item) => this.reorderByOverlay(item, template));
    }
    const ordered: any = {};
    const orderKeys: string[] = template?.__order || [];
    for (const key of orderKeys) {
      if (data.hasOwnProperty(key)) {
        ordered[key] = this.reorderByOverlay(data[key], template?.[key] || {});
      }
    }
    for (const key of Object.keys(data)) {
      if (!ordered.hasOwnProperty(key)) {
        ordered[key] = this.reorderByOverlay(data[key], template?.[key] || {});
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
     ARRAY FIELD RESOLVER
  ======================== */
  private resolveArrayField(
    internalData: any,
    arrayPath: string,
    filters?: Record<string, any>,
    returnField?: string
  ) {
    const arr = getValue(internalData, arrayPath);
    if (!Array.isArray(arr)) return null;

    const filtered = arr.filter((item) =>
      Object.entries(filters || {}).every(([k, v]) => item[k] === v)
    );

    if (!filtered.length) return null;
    if (returnField) return filtered[0][returnField];
    return filtered[0];
  }

  /* ============================================================
     BUILD STANDARD QUOTE RESPONSE
     Called for dataDirection === "response" to produce a
     normalized structure regardless of insurer API format.
  ============================================================ */
  private buildStandardQuoteResponse(
    mappedOutput: any,
    internalData: any,
    workflowContextData: any,
    insurerMaster: any,
    businessKeyName: string | null,
    coverCode: string | null,
    contractType: string | undefined,
    riskType: string | undefined,
    cpaYear: number | undefined,
    variant: any,
    previousInsurerMaster: any
  ) {
    const vaahanData = workflowContextData?.vaahanData || {};

    // ----- Quote Number -----
    const quoteNumber =
      mappedOutput?.ProposalNumber ||
      mappedOutput?.quoteNumber ||
      workflowContextData?.insurancePolicyNumber ||
      null;

    // ----- Policy Start/End Dates -----
    const policyStartDate =
      internalData?.PolicyStartDate ||
      workflowContextData?.policyStartDate ||
      moment().format("DD/MM/YYYY");

    const policyEndDate =
      internalData?.PolicyEndDate ||
      workflowContextData?.policyEndDate ||
      moment(policyStartDate, "DD/MM/YYYY")
        .clone()
        .add(1, "year")
        .subtract(1, "day")
        .format("DD/MM/YYYY");

    // ----- Risk Details -----
    const riskDetails = {
      vehicleNumber:  vaahanData?.registrationNo,
      engineNumber: vaahanData?.engineNumber,
      chassisNumber: internalData?.chassisNumber || vaahanData?.chassisNumber,
      manufactureYear: internalData?.manufactureYear || variant?.variant?.launchYear,
      fuelType: internalData?.fuelType || variant?.variant?.iFuelTypeCode,
      seatingCapacity: internalData?.SeatingCapacity || variant?.variant?.seatCapacity,
      cubicCapacity: internalData?.CubicCapacity || variant?.variant?.engineCapacity,
      carryingCapacity: internalData?.CarryingCapacity || variant?.variant?.carryingCapacity,
      bodyType: internalData?.bodyType || variant?.variant?.bodyType || null,
      vehicleClass: internalData?.vehicleclass,
      make:  workflowContextData.makeId || null,
      model:  workflowContextData.model || null,
      variant: variant?.variant?.variantName || null,
      newVehicle: internalData?.NewVehicle || (businessKeyName === "New Business" ? "Y" : "N"),
      rollOver: internalData?.RollOver,
      previousInsurer: previousInsurerMaster?.name || null,
      previousPolicyNumber: workflowContextData?.previousPolicyNumber || null,
      previousPolicyStartDate: internalData?.PreviousPolStartDt || workflowContextData?.previousPolicyStartDate || null,
      previousPolicyEndDate: internalData?.PreviousPolExpDt || workflowContextData?.previousPolicyEndDate || null,
    };

    // ----- Policy Details -----
    const policyDetails = {
      quoteNumber,
      policyStartDate,
      policyEndDate,
      insurerName: insurerMaster?.name || null,
      insurerLogo: insurerMaster?.logo || null,
      contractType,
      riskType,
      cover: coverCode,
      cpaRequired: internalData?.CPAReq || (cpaYear && cpaYear > 0 ? "Y" : "N"),
      validPUC: internalData?.ValidPUC || (businessKeyName === "New Business" ? "N" : "Y"),
      businessType: businessKeyName,
    };

    // ----- Premiums & Coverage (dynamic fallback) -----
    const coveragePremiums = {
      odPremium:
        mappedOutput?.odPremium ||
        workflowContextData?.odPremium ||
        workflowContextData?.premium?.odPremium ||
        0,
      tpPremium:
        mappedOutput?.tpPremium ||
        workflowContextData?.tpPremium ||
        workflowContextData?.premium?.tpPremium ||
        0,
      totalPremium:
        mappedOutput?.totalPremium ||
        workflowContextData?.totalPremium ||
        (workflowContextData?.premium?.odPremium || 0) +
        (workflowContextData?.premium?.tpPremium || 0),
      idv:
        mappedOutput?.idv ||
        workflowContextData?.idv ||
        vaahanData?.idv ||
        variant?.variant?.idv ||
        0,
      ncb:
        mappedOutput?.ncb ||
        workflowContextData?.ncb ||
        0,
    };

    // ----- Combine -----
    return {
      policyDetails,
      riskDetails,
      coveragePremiums,
    };
  }

  /* =======================
        TRANSFORM FUNCTION
  ======================== */
  async transformData(internalData: any, mappings: any) {
    console.log(JSON.stringify(internalData, null, 2), "internalData");
    let workflowInstanceId = mappings?.workflowInstanceId;
    console.log(workflowInstanceId, "workflowInstanceId");

    const workflowInstance = await this.repo.findFirst("workflowInstance", {
      id: workflowInstanceId,
      isDeleted: false,
    }) as any;

    let workflowContextData = workflowInstance?.contextData;
    const vehicleNo = workflowInstance?.contextData?.registrationNo;

    /* ---- Previous Insurer ---- */
    let previousInsurerMaster: any = null;
    if (internalData.RollOver === "Y" && internalData.prevInsurerId) {
      const prevRes = await this.safeCall<any>(
        () => this.getPreviousInsurer(internalData.prevInsurerId),
        "PREV_INSURER",
        internalData.prevInsurerId
      );
      if (!("stage" in prevRes)) previousInsurerMaster = prevRes;
    }

    /* ---- RC / Vaahan Data ---- */
    if (vehicleNo) {
      let rcVehicle = workflowInstance?.contextData?.vaahanData;
      if (rcVehicle && !("stage" in rcVehicle) && rcVehicle?.registrationDate) {
        internalData.registrationDate = rcVehicle.registrationDate;
        internalData.engineNumber = rcVehicle.engineNumber;
        internalData.chassisNumber = rcVehicle.chassisNumber;
      }
    }

    /* ---- Insurer Registry ---- */
    let insurer = await this.getInsurerRegistry(mappings.iRegistryId);
    let gInsurerId = insurer?.insurerRegistry?.gInsurerId;

    /* ---- Insurer Master (name + logo) ---- */
    let insurerMaster: any = null;
    if (gInsurerId) {
      const insurerRes = await this.safeCall<any>(
        () => this.getInsurerDetails(gInsurerId),
        "INSURER_MASTER",
        gInsurerId
      );
      if (!("stage" in insurerRes)) insurerMaster = insurerRes;
    }

    /* ---- Variant ---- */
    let variant: any = null;
    if (internalData?.variantId && gInsurerId) {
      variant = await this.getInsurerVariant(internalData.variantId, gInsurerId);
    }

    const v = variant?.variant;
    console.log(v, "bvvvhvhhhhb")
    if (v) {
      internalData.manufactureYear = v.launchYear ?? internalData.manufactureYear ?? null;
      internalData.fuelType = v.iFuelTypeCode ?? internalData.fuelType ?? null;
      internalData.CubicCapacity = v.engineCapacity ?? 0;
      internalData.SeatingCapacity = v.seatCapacity ?? 0;
      internalData.CarryingCapacity = v.carryingCapacity ?? 0;
    }

    internalData.engineNumber = internalData.engineNumber || null;
    internalData.chassisNumber = internalData.chassisNumber || null;
    internalData.idv = workflowContextData?.idv ?? 0;

    /* ---- Body Type ---- */
    let bodytypecode: string | null = null;
    if (variant?.variant?.iBodyTypeId && variant?.variant?.gInsurerId) {
      const bodyType = await this.safeCall<any>(
        () => this.getInsurerBodyType(variant.variant.iBodyTypeId, variant.variant.gInsurerId),
        "INSURER_BODY_TYPE",
        variant.variant.iBodyTypeId
      );
      if (!("stage" in bodyType)) bodytypecode = bodyType?.code || null;
    }

    /* ---- Cover Code ---- */
    let coverCode: string | null = null;
    if (workflowContextData?.policyTypeId && gInsurerId) {
      const coverRes = await this.safeCall<{ code?: string }>(
        () => this.getInsurerKeyValueStore(workflowContextData.policyTypeId, gInsurerId),
        "INSURER_COVER",
        workflowContextData.policyTypeId
      );
      if (!("stage" in coverRes)) coverCode = coverRes?.code || null;
    }

    /* ---- Business Type ---- */
    let businessKeyName: string | null = null;
    if (workflowContextData?.businessTypeId && gInsurerId) {
      const businessRes = await this.safeCall<{ keyName?: string }>(
        () => this.getInsurerKeyValueStore(workflowContextData.businessTypeId, gInsurerId),
        "INSURER_BUSINESS",
        workflowContextData.businessTypeId
      );
      if (!("stage" in businessRes)) businessKeyName = businessRes?.keyName || null;
    }

    /* ---- Vehicle Type ---- */
    let vehicleType: any = null;
    let vehicleclass: string | null = null;
    let vehicleTypeCode: string | null = null;

    if (workflowContextData?.subProductId && gInsurerId) {
      const vehicleRes = await this.safeCall<any>(
        () => this.getInsurerKeyValueStore(workflowContextData.subProductId, gInsurerId),
        "INSURER_VEHICLE_TYPE",
        internalData.subProductId
      );
      if (!("stage" in vehicleRes)) {
        vehicleType = vehicleRes;
        vehicleclass = vehicleRes?.keyName || null;
        vehicleTypeCode = vehicleRes?.code || null;
      }
    }

    if (vehicleTypeCode === "O") vehicleclass = "CA";
    else if (vehicleTypeCode === "T") vehicleclass = "C4";

    /* ---- Contract / Risk / Policy Dates ---- */
    let contractType: string | undefined;
    let riskType: string | undefined;
    let policyDates: { PolicyStartDate: string; PolicyEndDate: string } | undefined;
    let cpaYear: number | undefined;

    if (vehicleTypeCode === "O" && coverCode === "CO") {
      if (businessKeyName === "New Business") {
        policyDates = this.calculateThreeYrPolicyDates(internalData?.tpExpiryDate);
        contractType = "P13"; riskType = "F13"; cpaYear = 3;
      } else {
        policyDates = this.calculateOneYrPolicyDates(internalData?.tpExpiryDate);
        contractType = "PPV"; riskType = "FPV"; cpaYear = 1;
      }
    } else if (vehicleTypeCode === "O" && coverCode === "LO") {
      policyDates = this.calculateOneYrPolicyDates(internalData?.tpExpiryDate);
      contractType = "PPV"; riskType = "FPV"; cpaYear = 1;
    } else if (vehicleTypeCode === "O" && coverCode === "OD") {
      policyDates = this.calculateOneYrPolicyDates(workflowContextData?.odExpiryDate);
      contractType = "PVO"; riskType = "FVO"; cpaYear = 1;
    } else if (vehicleTypeCode === "T" && coverCode === "CO") {
      if (businessKeyName === "New Business") {
        policyDates = this.calculateFiveYrPolicyDates(workflowContextData?.tpExpiryDate);
        contractType = "P15"; riskType = "F15"; cpaYear = 5;
      } else {
        policyDates = this.calculateOneYrPolicyDates(internalData?.tpExpiryDate);
        contractType = "PTW"; riskType = "FTW"; cpaYear = 5;
      }
    } else if (vehicleTypeCode === "T" && coverCode === "LO") {
      policyDates = this.calculateOneYrPolicyDates(workflowContextData?.tpExpiryDate);
      contractType = "PTW"; riskType = "FTW"; cpaYear = 5;
    } else if (vehicleTypeCode === "T" && coverCode === "OD") {
      policyDates = this.calculateOneYrPolicyDates(workflowContextData?.odExpiryDate);
      contractType = "PWO"; riskType = "TWO"; cpaYear = 5;
    }

    internalData.vehicleclass = vehicleclass;
    internalData.vehicleType = vehicleType?.code;
    internalData.contractTypeResolved = contractType;
    internalData.riskTypeResolved = riskType;
    internalData.cpaYear = cpaYear;
    internalData.bodyType = bodytypecode;
    internalData.cover = coverCode;

    const isNewBusiness = businessKeyName === "New Business";
    internalData.RollOver = internalData.RollOver ?? (isNewBusiness ? "N" : "Y");
    internalData.NewVehicle = internalData.NewVehicle ?? (isNewBusiness ? "Y" : "N");

    if (internalData.RollOver === "Y") {
      const expiryDateStr = workflowContextData.tpExpiryDate || workflowContextData.odExpiryDate;
      if (expiryDateStr) {
        const mExp = moment(expiryDateStr, ["DD/MM/YYYY", "YYYY-MM-DD"]);
        internalData.PreviousPolExpDt = mExp.format("DD/MM/YYYY");
        internalData.PreviousPolStartDt = mExp.clone().subtract(1, "year").add(1, "day").format("DD/MM/YYYY");
        const policyStart = mExp.clone().add(1, "day");
        const policyEnd = policyStart.clone().add(1, "year").subtract(1, "day");
        internalData.PolicyStartDate = policyStart.format("DD/MM/YYYY");
        internalData.PolicyEndDate = policyEnd.format("DD/MM/YYYY");
      }
    } else {
      const policyStart = moment();
      const policyEnd = policyStart.clone().add(1, "year").subtract(1, "day");
      internalData.PolicyStartDate = policyStart.format("DD/MM/YYYY");
      internalData.PolicyEndDate = policyEnd.format("DD/MM/YYYY");
      internalData.PreviousPolExpDt = null;
      internalData.PreviousPolStartDt = null;
    }

    const isCpaApplicable = cpaYear && cpaYear > 0;
    internalData.CPAReq = isCpaApplicable ? "Y" : "N";
    internalData.ValidPUC = businessKeyName === "New Business" ? "N" : "Y";

    /* =======================
       DATA DIRECTION LOOKUP
    ======================== */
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
      return { stage: "DATADIRECTION", fieldPath: "", message: "DataDirection category not found", value: directionKey };
    }

    const DIRECTION_CODE_MAP = { request: "INBOUND", response: "OUTBOUND" };
    const dataDirectionItem = keyName.items.find(
      (item) =>
        item.categoryId === dataDirectionCategory.id &&
        item.code === DIRECTION_CODE_MAP[mappings.dataDirection]
    );
    if (!dataDirectionItem) {
      return { stage: "DATADIRECTION", fieldPath: "", message: `DataDirection item not found for ${mappings.dataDirection}`, value: directionKey };
    }

    /* =======================
       FIELD MAPPINGS + DICTS
    ======================== */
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

    /* ============================================================
       STEP 1: Run arrayConfigs FIRST — populates intermediate fields
       (odServTax, tpServTax, odGross, tpGross, etc.) into internalData.
       MUST happen before contextData is built.
    ============================================================ */
    const arrayConfigs: ArrayConfig[] = mappings.arrayConfigs || [];
    for (const cfg of arrayConfigs) {
      internalData[cfg.outputField] = this.resolveArrayField(
        internalData,
        cfg.arrayPath,
        cfg.filters,
        cfg.returnField
      );
    }

    /* ============================================================
       STEP 2: Build contextData AFTER arrayConfigs so all resolved
       intermediate fields are available for COMPUTED_FIELD formulas
       and USER_INPUT path mappings.
    ============================================================ */
    const contextData = {
      ...internalData,
      gInsurerId,
    };

    /* =======================
       APPLY MAPPINGS (flat insurer-specific output)
    ======================== */
    const mappedOutput = await this.mappingHandler.applyMappings(
      contextData,
      mappingRes.items,
      fieldDicts
    );

    /* ============================================================
       STEP 3: For RESPONSE direction — build the standard quote
       response structure from the flat mappedOutput.
       For REQUEST direction — apply overlay and return as-is.
    ============================================================ */
    if (mappings.dataDirection === "response") {
      const standardResponse = this.buildStandardQuoteResponse(
        mappedOutput,
        internalData,
        workflowContextData,
        insurerMaster,
        businessKeyName,
        coverCode,
        contractType,
        riskType,
        cpaYear,
        variant,
        previousInsurerMaster
      );

      console.log("STANDARD QUOTE RESPONSE:\n", JSON.stringify(standardResponse, null, 2));
      return standardResponse;
    }

    /* =======================
       REQUEST: SCHEMA + OVERLAY
    ======================== */
    let output = mappedOutput;

    const schemaRes = await this.safeCall<SchemaResponse>(
      () =>
        this.getSchemaResponse(mappings.requestSchemaId, mappings.apiCategoryId),
      "SCHEMA",
      mappings.requestSchemaId
    );
    if ("stage" in schemaRes) return schemaRes;

    const baseSchemaId = schemaRes.requestSchemaId;

    const schemaOverlayRes = await this.safeCall<SchemaOverlayResponse>(
      () => this.getSchemaOverlay(baseSchemaId!, mappings.iRegistryId),
      "SCHEMA_OVERLAY",
      baseSchemaId
    ) as any;

    const overlayRaw = schemaOverlayRes?.overlaySchema;
    const overlayParsed = typeof overlayRaw === "string" ? JSON.parse(overlayRaw) : overlayRaw;
    if (overlayParsed?.order) {
      const nestedOrder = this.buildNestedOverlay(overlayParsed.order);
      output = this.reorderByOverlay(output, nestedOrder);
    }

    const schemaId = schemaRes.requestSchemaId || mappings.requestSchemaId;
    const schema = await this.safeCall<any>(() => this.getSchema(schemaId), "SCHEMA", schemaId);
    if ("stage" in schema) return schema;

    if (schema?.jsonSchema && typeof schema.jsonSchema === "string") {
      schema.jsonSchema = JSON.parse(schema.jsonSchema);
    }

    // console.log("FINAL REQUEST OUTPUT:\n", JSON.stringify(output, null, 2));
    return output;
  }
}