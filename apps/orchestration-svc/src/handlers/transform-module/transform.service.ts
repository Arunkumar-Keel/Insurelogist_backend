import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { MotorEnrichmentContext } from "./types/motor.types";
import { ArrayConfig, ResolvedData } from "./types/transform.types";
import { FieldDictionary, FieldMapping } from "./types/mapping.types";
import { buildNestedOverlay, reorderByOverlay } from "./common/schema-overlay.util";
import { isSafeError, safeCall } from "./common/safe-call.util";
import { resolveArrayField } from "./common/array-resolver.util";
import { DataDirectionService } from "./common/data-direction.service";
import { buildMotorResolvedData } from "./motor/motor-resolver.service";
import { buildStandardQuoteResponse } from "./motor/motor-standard-response.service";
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

  private getSchemaResponse = (requestSchemaId: string, apiCategoryId: string) =>
    this.grpc.verify("api_engine", "getApiSchema", { requestSchemaId, apiCategoryId }, "apiOperation", { returnData: true });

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
    const makeId = contextData?.makeId ?? contextData?.vaahanData?.mMakeId;
const modelId = contextData?.modelId ?? contextData?.vaahanData?.mModelId;

if (makeId || modelId) {
  console.log(JSON.stringify(contextData, null, 2), "internalDatainternalData");
}
    
    /* ---- Insurer Registry ---- */
    const insurer = await this.getInsurerRegistry(mappings.iRegistryId);
    const gInsurerId: string = insurer?.insurerRegistry?.gInsurerId;
    
    /* ---- Category-specific enrichment ---- */
    // Extend this switch for health, life, etc.
    const productCategory = contextData?.productCategory ?? mappings?.productCategory;
    const isMotor = productCategory === "motor";
    let resolvedData: ResolvedData = { ...contextData };
    let motorCtx: MotorEnrichmentContext | null = null;

    if (isMotor) {
      motorCtx =
        await this.motorEnrichmentService.buildMotorEnrichment(
          contextData,
          gInsurerId,
        );
      resolvedData = buildMotorResolvedData(contextData, motorCtx);

    }
  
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
      ? { ...resolvedData, ...contextData, gInsurerId }  // contextData has  merged from internalData
      : { ...resolvedData, ...contextData, gInsurerId };
    const mappedOutput = await this.mappingHandler.applyMappings(
      mappingContext,
      scalarMappings,
      fieldDicts,
    );

    //   /* ---- Response direction: return standard quote ---- */
    //   if (mappings.dataDirection === "response" && isMotor && motorCtx) {
    //       const status   = mappedOutput?.Status;
    // const errMsg   = mappedOutput?.ErrorMessage;
    // const isFailed = typeof status === "string" &&
    //   ["fail", "failure", "error"].includes(status.trim().toLowerCase());

    // if (isFailed) {
    //   return {
    //     success: false,
    //     error: {
    //       status:  status.trim(),
    //       message: errMsg ?? "Insurer API returned a failure response",
    //     },
    //   };
    // }
    //     const standardResponse = buildStandardQuoteResponse(
    //       mappedOutput,
    //       resolvedData,
    //       contextData,
    //       motorCtx,
    //     );
    //     // console.log("STANDARD QUOTE RESPONSE:\n", JSON.stringify(standardResponse, null, 2));
    //     return standardResponse;
    //   }

    //   // For non-motor response or any other category response — return raw mapped output
    //   if (mappings.dataDirection === "response") {
    //     return mappedOutput;
    //   }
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

      // ---- Motor response: check for failure then build standard quote ----
      if (isMotor && motorCtx) {
        const status = mappedOutput?.Status;
        const errMsg = mappedOutput?.ErrorMessage;
        const isFailed = typeof status === "string" &&
          ["fail", "failure", "error"].includes(status.trim().toLowerCase());

        if (isFailed) {
          return {
            success: false,
            error: {
              status: status.trim(),
              message: errMsg ?? "Insurer API returned a failure response",
            },
          };
        }

        const standardResponse = buildStandardQuoteResponse(
          mappedOutput,
          resolvedData,
          contextData,
          motorCtx,
        );
        return standardResponse;
      }

      // Non-motor response — return raw mapped output
      return mappedOutput;
    }

    /* ---- Request direction: apply schema overlay + validation ---- */
    const schemaRes = await safeCall(
      () => this.getSchemaResponse(mappings.requestSchemaId, mappings.apiCategoryId),
      "SCHEMA",
      mappings.requestSchemaId,
    ) as any;
    if (isSafeError(schemaRes)) return schemaRes;

    const schemaOverlayRes = await safeCall(
      () => this.getSchemaOverlay(schemaRes.requestSchemaId!, mappings.iRegistryId),
      "SCHEMA_OVERLAY",
      schemaRes.requestSchemaId,
    ) as any;

    const overlayRaw = schemaOverlayRes?.overlaySchema;
    const overlayParsed = typeof overlayRaw === "string" ? JSON.parse(overlayRaw) : overlayRaw;

    let output = mappedOutput;
    if (overlayParsed?.order) {
      const nestedOrder = buildNestedOverlay(overlayParsed.order);
      output = reorderByOverlay(output, nestedOrder);
    }

    const schemaId = schemaRes.requestSchemaId || mappings.requestSchemaId;
    const schema = await safeCall(() => this.getSchema(schemaId), "SCHEMA", schemaId) as any;
    if (isSafeError(schema)) return schema;

    if (schema?.jsonSchema && typeof schema.jsonSchema === "string") {
      schema.jsonSchema = JSON.parse(schema.jsonSchema);
    }

    console.log("FINAL REQUEST OUTPUT:\n", JSON.stringify(output, null, 2));
    return output;
  }
}