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
   * This takes mapped data from workFlowInPut and converts it to a dynamic HTML form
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
      const actionUrl = config.actionUrl;
      const method = config.method;

      let mappedData: Record<string, any> = {};

      // If config explicitly defines the registry details, execute manual field mapping directly to avoid ApiSchema requirement
      if (config.apiCategoryId && config.iRegistryId) {
        try {
          this.logger.debug(
            `Executing raw field mapping extraction for HTML form`,
          );

          // Bypass TransformService and fetch fields directly to avoid API Operation validation!
          const mappingRes: any = await this.grpc.verify(
            "api_engine",
            "getFieldMap",
            {
              iRegistryId: config.iRegistryId,
              apiCategoryId: config.apiCategoryId,
              dataDirectionId: undefined, // Intentionally undefined to fetch all fields for this category!
            },
            "getFieldMapping",
            { returnData: true },
          );

          if (
            mappingRes &&
            mappingRes.items &&
            Array.isArray(mappingRes.items)
          ) {
            for (const field of mappingRes.items) {
              const fieldName = field.externalFieldPath;
              if (!fieldName) continue;

              let mappingCfg = field.mappingConfig;
              if (typeof mappingCfg === "string") {
                try {
                  mappingCfg = JSON.parse(mappingCfg);
                } catch (e) {
                  continue;
                }
              }

              if (!mappingCfg) continue;

              let val = await resolveBySourceType(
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
            `Failed to execute direct field mapping, falling back to raw input: ${err.message}`,
          );
        }
      }

      // Allow overriding which object key to use for inputs, or default to the root workFlowInPut
      const inputData = config.inputKey
        ? mappedData[config.inputKey]
        : mappedData;

      if (!inputData || typeof inputData !== "object") {
        this.logger.warn(
          `Invalid input data for HTML generation in step: ${workflowStep.stepCode}`,
        );
      }

      let hiddenInputs = "";
      if (inputData) {
        for (const [key, value] of Object.entries(inputData)) {
          // Avoid serializing huge or complex nested objects directly into value attributes if they shouldn't be there
          if (typeof value !== "object" && value !== undefined) {
            const safeVal = String(value !== null ? value : "")
              .replace(/"/g, "&quot;");
            hiddenInputs += `  <input type="hidden" name="${key}" id="${key}" value="${safeVal}">\n`;
          }
        }
      }

      const formId = config.formId || "PostForm";
      const formName = config.formName || formId;
      const title = config.title || "Payment Redirection";
      const autoSubmit = config.autoSubmit !== false;
      const autoSubmitScript = autoSubmit
        ? `<script type="text/javascript">document.getElementById("${formId}").submit();</script>`
        : "";

      const htmlForm = `<html> \n<head><title>${title}</title></head>\n<body> \n<form id="${formId}" name="${formName}" autocomplete="off" action="${actionUrl}" method="${method}"> \n${hiddenInputs}  <input type="submit" class="btn-view-summary" value="Submit" title="Submit"> \n</form> \n${autoSubmitScript}\n</body> \n</html>`;

      this.logger.log("HTML form generated successfully", {
        stepCode: workflowStep.stepCode,
        duration: Date.now() - startTime,
      });

      const outputKey = config.outputKey || "paymentFormHtml";

      const txId =
        inputData?.Transaction_ID ||
        workFlowInPut?.Transaction_ID ||
        inputData?.txnid ||
        workFlowInPut?.txnid ||
        inputData?.transactionId ||
        workFlowInPut?.transactionId;

      return {
        success: true,
        outputData: {
          paymentFormHtml: htmlForm, // Guaranteed backward compatibility for existing consumers
          ...(outputKey !== "paymentFormHtml" ? { [outputKey]: htmlForm } : {}),
          premium: inputData?.premium || workFlowInPut?.premium,
          Transaction_ID: txId, // Guaranteed backward compatibility for Royal Sundaram
          txnid: txId,
          transactionId: txId,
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
