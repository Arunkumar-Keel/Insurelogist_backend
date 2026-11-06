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
      console.log(config, "bhhbbhhbhb");
      const actionUrl = config.actionUrl;
      const method = config.method;

      let mappedData: Record<string, any> = {};

      console.log("--- RAW WORKFLOW INPUT RECEIVED BY FORM GENERATOR ---");
      console.log(JSON.stringify(workFlowInPut, null, 2));
      console.log("---------------------------------------------------");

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
      let inputData: any;
      if (config.inputKey) {
        inputData = mappedData[config.inputKey] || workFlowInPut?.[config.inputKey] || {};
      } else {
        inputData = Object.keys(mappedData).length > 0 ? mappedData : workFlowInPut;
      }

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
            hiddenInputs += `  <input type="hidden" name="${key}" id="${key}" value="${value !== null ? value : ""}">\n`;
          }
        }
      }

      const htmlForm = `<html> 
<body> 
<form id="PostForm" name="PostForm" autocomplete="off" action="${actionUrl}" method="${method}"> 
${hiddenInputs}  <input type="submit" class="btn-view-summary" value="Submit" title="Submit"> 
</form> 
</body> 
</html>`;

      this.logger.log("HTML form generated successfully", {
        stepCode: workflowStep.stepCode,
        duration: Date.now() - startTime,
      });

      return {
        success: true,
        outputData: {
          paymentFormHtml: htmlForm,
          premium: inputData?.premium || workFlowInPut?.premium,
          Transaction_ID:
            inputData?.Transaction_ID || workFlowInPut?.Transaction_ID,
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
