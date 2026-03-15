import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ArrayConfig, ResolvedData } from "./types/transform.types";
import { FieldDictionary, FieldMapping } from "./types/mapping.types";
import { buildNestedOverlay, reorderByOverlay } from "./common/schema-overlay.util";
import { isSafeError, safeCall } from "./common/safe-call.util";
import { resolveArrayField } from "./common/array-resolver.util";
import { DataDirectionService } from "./common/data-direction.service";
import { MotorEnrichmentService } from "./motor/motor-enrichment.service";
import { ArrayMappingHandler } from "../transform/array-mapping.handler";


@Injectable()
export class TransformService {
  private mappingHandler: MappingHandler;

  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService,
    private readonly validator: ValidationHandler,
    private readonly repo: RepositoryService,
    private readonly dataDirectionService: DataDirectionService,
    private readonly motorEnrichmentService: MotorEnrichmentService,
  ) {
    this.mappingHandler = new MappingHandler(
      this.dataTransformer,
      this.grpc,
      this.validator,
    );
  }


  /* ======================= GRPC FETCH METHODS ======================== */
  private getSchema = (id: string) =>
    this.grpc.verify("api_engine", "GetSchema", { id }, "schema", { returnData: true });

  private getInsurerRegistry = (id: string) =>
    this.grpc.verify("api_engine", "GetInsurerRegistry", { id }, "InsurerRegistry", { returnData: true });

  private getFieldDictionary = (id: string) =>
    this.grpc.verify("api_engine", "getFieldDictionary", { id }, "FieldDictionary", { returnData: true });

  private getFieldMapping = (iRegistryId: string, apiCategoryId: string, dataDirectionId: string) =>
    this.grpc.verify("api_engine", "getFieldMap", { iRegistryId, apiCategoryId, dataDirectionId }, "getFieldMapping", { returnData: true });

  private fetchApiSchema = (schemaId: string, apiCategoryId: string, direction: "request" | "response") => {
    if (direction === "response") {
      return this.grpc.verify(
        "api_engine",
        "getApiSchemaResponse",
        { responseSchemaId: schemaId, apiCategoryId },
        "apiOperation",
        { returnData: true }
      );
    }
    return this.grpc.verify(
      "api_engine",
      "getApiSchema",
      { requestSchemaId: schemaId, apiCategoryId },
      "apiOperation",
      { returnData: true }
    );
  };
  private getSchemaOverlay = (baseSchemaId: string, iRegistryId: string) =>
    this.grpc.verify("api_engine", "GetSchemaOverlayTransform", { baseSchemaId, iRegistryId }, "schemaOverlay", { returnData: true });








  /* ======================= MAIN TRANSFORM ======================== */
  async transformData(internalData: any, mappings: any) {
    /* ---- Load workflow instance — contextData is the single source of truth ---- */
    const workflowInstance = await this.repo.findActiveById("workflowInstance",
      mappings?.workflowInstanceId,
    ) as any;
    // contextData drives everything. internalData is only used for API-response
    // fields that come back from the insurer (not pre-existing context).
    const contextData: Record<string, any> = {
      ...(workflowInstance?.contextData ?? {}),
      ...internalData,  // internalData wins on conflict
    };
   
    /* ---- Insurer Registry ---- */
    const insurer = await this.getInsurerRegistry(mappings.iRegistryId);
    const gInsurerId: string = insurer?.insurerRegistry?.gInsurerId;

    /* ---- Category-specific enrichment ---- */
    // Extend this switch for health, life, etc.
    const productCategory = contextData?.productCategory ?? mappings?.productCategory;
    const isMotor = productCategory === "motor";
  if (isMotor) {
  // Motor-specific IDs
  const makeId = contextData?.makeId ?? contextData?.vaahanData?.mMakeId;
  const modelId = contextData?.modelId ?? contextData?.vaahanData?.mModelId;
  const rtoId = contextData?.rtoId ?? contextData?.vaahanData?.mRtoId;
  const variantId = contextData?.variantId ?? contextData?.vaahanData?.mVariantId;

  if (makeId) contextData.makeId = makeId;
  if (modelId) contextData.modelId = modelId;
  if (rtoId) contextData.rtoId = rtoId;
  if (variantId) contextData.variantId = variantId;

  console.log(JSON.stringify(contextData, null, 2), "Motor internalData");

  // Fetch insurer key-value mappings
  const getKvs = (baseKvsId: string) =>
    this.grpc.verify(
      "motor_insurer",
      "GetInsurerKeyValueByPolicy",
      { baseKvsId, gInsurerId },
      "kvs",
      { returnData: true }
    );

  const [businessRes, policyTypeRes, subProductRes] = await Promise.all([
    contextData.businessTypeId ? getKvs(contextData.businessTypeId) : null,
    contextData.policyTypeId ? getKvs(contextData.policyTypeId) : null,
    contextData.subProductId ? getKvs(contextData.subProductId) : null,
  ]);

  contextData.businessKeyName = businessRes?.keyName ?? null;
  contextData.cover = (policyTypeRes as any)?.code ?? null;
  contextData.vehicleTypeCode = subProductRes?.code ?? null;
  contextData.policyTypeKeyName = (policyTypeRes as any)?.keyName ?? null;
  contextData.subProductKeyName = (subProductRes as any)?.keyName ?? null;
  console.log(contextData.subProductKeyName,"subProductKeyName")
  contextData.ncbId = contextData.ncbId ?? null; 
}
    let resolvedData: ResolvedData = { ...contextData };

   

    /* ---- Array configs ---- */
    const arrayConfigs: ArrayConfig[] = mappings.arrayConfigs || [];
    for (const cfg of arrayConfigs) {
      resolvedData[cfg.outputField] = resolveArrayField(
        resolvedData,
        cfg.arrayPath,
        cfg.filters,
        cfg.returnField,
      );
    }

    /* ---- Data direction ---- */
    const directionItem =
      await this.dataDirectionService.resolveDataDirectionItem(
        mappings.dataDirection,
      );
    if (isSafeError(directionItem)) return directionItem;

    /* ---- Field mappings ---- */
    const mappingRes = await safeCall<{ items: FieldMapping[] }>(
      () => this.getFieldMapping(mappings.iRegistryId, mappings.apiCategoryId, directionItem.id),
      "MAPPING",
      directionItem.id,
    );

    if (isSafeError(mappingRes) || !(mappingRes as any).items?.length) return mappingRes;
    const mappingResTyped = mappingRes as { items: FieldMapping[] };

    /* ---- Field dictionaries ---- */
    const mappingsWithFieldId = mappingResTyped.items.filter((item) => item.fieldId);
    const fieldDicts: FieldDictionary[] = (
      await Promise.all(
        mappingsWithFieldId.map((i) =>
          safeCall(() => this.getFieldDictionary(i.fieldId!), "FIELD", i.fieldId),
        ),
      )
    ).filter((f) => f && !isSafeError(f)) as FieldDictionary[];

    /* ============================================================
      NEW: SEPARATE SCALAR AND ARRAY MAPPINGS
      Process array mappings BEFORE scalar mappings
   ============================================================ */
    const scalarMappings = mappingResTyped.items.filter((m) => !m.isArrayMapping);
    const arrayMappings = mappingResTyped.items.filter((m) => m.isArrayMapping);


    // NEW: Process array mappings first using STATIC method
    console.log(`[TRANSFORM] Processing ${arrayMappings.length} array mappings`);
    for (const arrayMapping of arrayMappings) {
      console.log(`[ARRAY MAPPING] Processing: ${arrayMapping.externalFieldPath}`);
      if (arrayMapping.arrayMetadata) {
        const result = ArrayMappingHandler.processArrayMapping(
          resolvedData,
          arrayMapping,
          contextData
        );
        console.log(`[ARRAY MAPPING] Result:`, JSON.stringify(result, null, 2));
      }
    }
    const mappingContext = mappings.dataDirection === "response"
      ? { ...resolvedData, ...contextData, gInsurerId }  
      : { ...resolvedData, ...contextData, gInsurerId };
    const mappedOutput = await this.mappingHandler.applyMappings(
      mappingContext,
      scalarMappings,
      fieldDicts,
    );

    
  
    if (mappings.dataDirection === "response") {


      if (mappings?.workflowInstanceId && internalData?.Data) {
        const idvPatch: Record<string, any> = {};

        if (internalData.Data.idv_2 !== undefined) {
          idvPatch.IDV = internalData.Data.idv_2;
        }

        if (Object.keys(idvPatch).length > 0) {
          await this.repo.update(
            "workflowInstance",
            { id: mappings.workflowInstanceId },
            {
              contextData: {
                ...(workflowInstance?.contextData ?? {}),
                ...idvPatch,
              },
            },
          );
          console.log("contextData patched with IDV values:", idvPatch);
        }
      }
    }
   
    /* ---- Request direction: apply schema overlay + validation ---- */
    let output = mappedOutput;
    if (mappings.dataDirection === "request") {
      const schemaIdToFetch = mappings.requestSchemaId;

      const schemaRes = await safeCall(
        () => this.fetchApiSchema(schemaIdToFetch, mappings.apiCategoryId, mappings.dataDirection),
        "SCHEMA",
        schemaIdToFetch
      );
      if (isSafeError(schemaRes)) return schemaRes;

      const schemaOverlayRes = await safeCall(
        () => this.getSchemaOverlay(schemaRes.requestSchemaId!, mappings.iRegistryId),
        "SCHEMA_OVERLAY",
        schemaRes.requestSchemaId,
      ) as any;

      const overlayRaw = schemaOverlayRes?.overlaySchema;
      const overlayParsed = typeof overlayRaw === "string" ? JSON.parse(overlayRaw) : overlayRaw;

      if (overlayParsed?.order) {
        const nestedOrder = buildNestedOverlay(overlayParsed.order);
        output = reorderByOverlay(output, nestedOrder);
      }

      const resolvedSchemaId = schemaRes.requestSchemaId || mappings.requestSchemaId;
      const schema = await safeCall(() => this.getSchema(resolvedSchemaId), "SCHEMA", resolvedSchemaId) as any;
      if (isSafeError(schema)) return schema;

      if (schema?.jsonSchema && typeof schema.jsonSchema === "string") {
        schema.jsonSchema = JSON.parse(schema.jsonSchema);
      }
    }

    console.log("FINAL REQUEST OUTPUT:\n", JSON.stringify(output, null, 2));
    return output;
  }

  //   async transformData(internalData: any, mappings: any) {

  // console.log(JSON.stringify(internalData, null, 2),"nnjnnnjnj"); 
  //     /* ---- Load workflow instance ---- */
  //     const workflowInstance = await this.repo.findActiveById(
  //       "workflowInstance",
  //       mappings?.workflowInstanceId,
  //     ) as any;

  //     const contextData: Record<string, any> = {
  //       ...(workflowInstance?.contextData ?? {}),
  //       ...internalData,
  //     };

  //     /* ---- Insurer Registry ---- */
  //     const insurer = await this.getInsurerRegistry(mappings.iRegistryId);
  //     const gInsurerId: string = insurer?.insurerRegistry?.gInsurerId;
  //     contextData.gInsurerId = gInsurerId;

  //     /* ---- Motor: resolve only 3 keys needed for field mapping conditions ---- */
  //     const productCategory = contextData?.productCategory ?? mappings?.productCategory;

  //     if (productCategory === "motor" && gInsurerId) {

  //       const getKvs = (baseKvsId: string) =>
  //         this.grpc.verify(
  //           "motor_insurer",
  //           "GetInsurerKeyValueByPolicy",
  //           { baseKvsId, gInsurerId },
  //           "kvs",
  //           { returnData: true }
  //         );

  //       const [businessRes, policyTypeRes, subProductRes] = await Promise.all([
  //         contextData.businessTypeId
  //           ? safeCall(() => getKvs(contextData.businessTypeId), "BUSINESS", contextData.businessTypeId)
  //           : Promise.resolve(null),

  //         contextData.policyTypeId
  //           ? safeCall(() => getKvs(contextData.policyTypeId), "POLICY_TYPE", contextData.policyTypeId)
  //           : Promise.resolve(null),

  //         contextData.subProductId
  //           ? safeCall(() => getKvs(contextData.subProductId), "SUB_PRODUCT", contextData.subProductId)
  //           : Promise.resolve(null),
  //       ]);
  //       contextData.subProductKeyName = subProductRes?.keyName;
  //       // Patch contextData — used by CONDITIONAL_LOGIC in field mappings
  //       if (businessRes && !isSafeError(businessRes)) {
  //         contextData.businessKeyName = (businessRes as any)?.keyName ?? null;
  //       }
  //       if (policyTypeRes && !isSafeError(policyTypeRes)) {
  //         contextData.coverCode = (policyTypeRes as any)?.code ?? null;
  //         contextData.policyTypeKeyName = (policyTypeRes as any)?.keyName ?? null;
  //       }

  //       contextData._today = moment().format("YYYY-MM-DD");

  //     }
  //     console.log(contextData, "contextData")
  //    /* ---- Data direction ---- */
  //     const directionItem = await this.dataDirectionService.resolveDataDirectionItem(
  //       mappings.dataDirection,
  //     );
  //     if (isSafeError(directionItem)) return directionItem;

  //     /* ---- Field mappings ---- */
  //     const mappingRes = await safeCall<{ items: FieldMapping[] }>(
  //       () => this.getFieldMapping(
  //         mappings.iRegistryId,
  //         mappings.apiCategoryId,
  //         directionItem.id
  //       ),
  //       "MAPPING",
  //       directionItem.id,
  //     );

  //     if (isSafeError(mappingRes) || !(mappingRes as any).items?.length) return mappingRes;
  //     const mappingResTyped = mappingRes as { items: FieldMapping[] };

  //     /* ---- Field dictionaries ---- */
  //     const mappingsWithFieldId = mappingResTyped.items.filter((item) => item.fieldId);
  //     const fieldDicts: FieldDictionary[] = (
  //       await Promise.all(
  //         mappingsWithFieldId.map((i) =>
  //           safeCall(() => this.getFieldDictionary(i.fieldId!), "FIELD", i.fieldId),
  //         ),
  //       )
  //     ).filter((f) => f && !isSafeError(f)) as FieldDictionary[];

  //     /* ---- Separate scalar and array mappings ---- */
  //     const scalarMappings = mappingResTyped.items.filter((m) => !m.isArrayMapping);
  //     const arrayMappings = mappingResTyped.items.filter((m) => m.isArrayMapping);

  //     for (const arrayMapping of arrayMappings) {
  //       if (arrayMapping.arrayMetadata) {
  //         ArrayMappingHandler.processArrayMapping(
  //           contextData,
  //           arrayMapping,
  //           contextData
  //         );
  //       }
  //     }

  //     /* ---- Apply mappings ---- */
  //     const mappedOutput = await this.mappingHandler.applyMappings(
  //       contextData,
  //       scalarMappings,
  //       fieldDicts,
  //     );



  //     console.log("FINAL OUTPUT:\n", JSON.stringify(mappedOutput, null, 2));
  //     return mappedOutput;
  //   }
}