import { Injectable, Logger } from "@nestjs/common";
import { FieldMappingService } from "../api-call-handler/field-mapping.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { resolveBySourceType } from "../transform/utils/generation-type.resolver";
import { ValidationHandler } from "../validation-handler/validation.handler";

@Injectable()
export class HtmlFormGeneratorHandler {
  private readonly logger = new Logger(HtmlFormGeneratorHandler.name);

  constructor(
    private readonly fieldMappingService: FieldMappingService,
    private readonly grpc: DynamicGrpcValidationService,
  ) {}

  /**
   * Execute HTML Form Generation logic
   * Dynamically resolves field mappings and generates an auto-submitting HTML form
   */
  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInPut: Record<string, any>,
  ): Promise<any> {
    const startTime = Date.now();
    try {
      this.logger.log(
        `Executing HTML_FORM_GENERATION for step: ${workflowStep.stepCode}`,
        {
          stepInstanceId: workflowStepInstance.id,
        },
      );

      const config =
        typeof workflowStep.config === "string"
          ? JSON.parse(workflowStep.config)
          : workflowStep.config || {};

      const actionUrl = config.actionUrl || "";
      const method = (config.method || "POST").toUpperCase();

      let mappedData: Record<string, any> = {};

      // Dynamically resolve field mappings if registry and category are defined in step config
      if (config.apiCategoryId && config.iRegistryId) {
        try {
          this.logger.debug(
            `Executing dynamic field mapping extraction for HTML form`,
          );

          const dataDirectionId =
            config.dataDirectionId ||
            (typeof config.dataDirection === "string" &&
            config.dataDirection.length > 20
              ? config.dataDirection
              : undefined);

          const mappingRes: any = await this.grpc.verify(
            "api_engine",
            "GetFieldMap",
            {
              iRegistryId: config.iRegistryId,
              apiCategoryId: config.apiCategoryId,
              dataDirectionId,
            },
            "getFieldMapping",
            { returnData: true },
          );

          if (mappingRes?.items && Array.isArray(mappingRes.items)) {
            for (const field of mappingRes.items) {
              const fieldName = field.externalFieldPath;
              if (!fieldName) continue;

              let mappingCfg = field.mappingConfig;
              if (typeof mappingCfg === "string") {
                try {
                  mappingCfg = JSON.parse(mappingCfg);
                } catch {
                  continue;
                }
              }

              if (!mappingCfg) continue;

              const val = await resolveBySourceType(
                undefined,
                mappingCfg,
                this.grpc,
                new ValidationHandler(),
                fieldName,
                workFlowInPut,
              );
              mappedData[fieldName] =
                val !== undefined && val !== null ? val : "";
            }
          }
        } catch (err) {
          this.logger.warn(
            `Failed to execute dynamic field mapping, falling back to input context: ${err.message}`,
          );
        }
      }

      // If mapped data was resolved, use it; otherwise fall back to workFlowInPut
      const hasMappedFields = Object.keys(mappedData).length > 0;
      const sourceData = hasMappedFields ? mappedData : workFlowInPut;

      let inputData: any;
      if (config.inputKey) {
        inputData = mappedData[config.inputKey] || workFlowInPut?.[config.inputKey] || sourceData[config.inputKey] || sourceData;
      } else {
        inputData = sourceData;
      }

      if (!inputData || typeof inputData !== "object") {
        this.logger.warn(
          `Invalid input data for HTML generation in step: ${workflowStep.stepCode}`,
        );
      }

      const outputKey = config.outputKey || "paymentFormHtml";
      const excludeKeys = new Set([
        outputKey,
        ...(Array.isArray(config.excludeKeys)
          ? config.excludeKeys
          : ["metadata"]),
      ]);

      let hiddenInputs = "";
      if (inputData && typeof inputData === "object") {
        for (const [key, value] of Object.entries(inputData)) {
          if (
            typeof value !== "object" &&
            value !== undefined &&
            !excludeKeys.has(key)
          ) {
            const safeVal = String(value !== null ? value : "").replace(
              /"/g,
              "&quot;",
            );
            hiddenInputs += `  <input type="hidden" name="${key}" id="${key}" value="${safeVal}">\n`;
          }
        }
      }

      const formId = config.formId || "PostForm";
      const formName = config.formName || formId;
      const title = config.title || "Payment Redirection";
      const submitButtonText = config.submitButtonText || "Submit";
      const autoSubmit = config.autoSubmit !== false;
      const autoSubmitScript = autoSubmit
        ? `<script type="text/javascript">document.getElementById("${formId}").submit();</script>`
        : "";

      const htmlForm = `<html>\n<head><title>${title}</title></head>\n<body>\n<form id="${formId}" name="${formName}" autocomplete="off" action="${actionUrl}" method="${method}">\n${hiddenInputs}  <input type="submit" class="btn-view-summary" value="${submitButtonText}" title="${submitButtonText}">\n</form>\n${autoSubmitScript}\n</body>\n</html>`;

      this.logger.log("HTML form generated successfully", {
        stepCode: workflowStep.stepCode,
        duration: Date.now() - startTime,
      });

      return {
        success: true,
        outputData: {
          ...workFlowInPut,
          ...inputData,
          [outputKey]: htmlForm,
        },
      };
    } catch (error) {
      this.logger.error("HTML form generation failed", {
        stepCode: workflowStep.stepCode,
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: "HTML_FORM_GENERATION_ERROR",
          message: error.message,
        },
      };
    }
  }
}
