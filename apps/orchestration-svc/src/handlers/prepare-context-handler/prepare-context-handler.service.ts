import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { ResponseFactory } from "@app/shared";

@Injectable()
export class PrepareContextHandler {
  private readonly logger = new Logger(PrepareContextHandler.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Execute context preparation logic
   * This pulls data from previous workflow instances/steps and injects into current context
   */
  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInPut: Record<string, any>,
  ): Promise<any> {
    const startTime = Date.now();
    try {
      const config =
        typeof workflowStep.config === "string"
          ? JSON.parse(workflowStep.config)
          : workflowStep.config || {};

      this.logger.log(
        `Executing PREPARE_CONTEXT for step: ${workflowStep.stepCode}`,
        {
          stepInstanceId: workflowStepInstance.id,
        },
      );

      const { source, mappings } = config;
      if (!source) {
        throw new Error("Source configuration missing in PREPARE_CONTEXT step");
      }

      // 1. Determine lookup identifiers
      const entityId =
        workFlowInPut.entityId ||
        workflowStepInstance.workflowInstance?.entityId;
      const instanceKey =
        workFlowInPut.instanceKey ||
        workFlowInPut.quoteId ||
        workFlowInPut.proposalId;

      if (!entityId) {
        throw new Error("No entityId found to search for previous context");
      }

      // 2. Search for the source step instance
      // We look for the MOST RECENT successful step instance that matches our criteria
      const sourceStepInstance =
        await this.prisma.workflowStepInstance.findFirst({
          where: {
            instanceKey: instanceKey || undefined,
            stepStatus: "completed",
            workflowInstance: {
              entityId: entityId,
              workflowDefinition: source.workflowCode
                ? {
                    code: source.workflowCode,
                  }
                : undefined,
            },
            step: source.stepCode
              ? {
                  stepCode: source.stepCode,
                }
              : undefined,
            isDeleted: false,
          },
          orderBy: {
            completedAt: "desc",
          },
          include: {
            step: true,
            workflowInstance: {
              select: {
                id: true,
                entityId: true,
                contextData: true,  // original user input saved at workflow creation
              },
            },
          },
        });

      if (!sourceStepInstance) {
        this.logger.warn(
          "Source step instance not found for context preparation",
          {
            entityId,
            instanceKey,
            sourceConfig: source,
          },
        );

        // If mandatory, we should fail, but often we might want to continue with empty context
        if (config.mandatory === true) {
          throw new Error(
            `Mandatory source context not found for ${source.workflowCode || "any"} : ${source.stepCode || "any"}`,
          );
        }

        return {
          success: true,
          outputData: workFlowInPut, // continue with current input
          message: "No source context found; proceeding with current input",
        };
      }

      // 3. Extract and map data based on sourceType
      //
      //  "output"  → WorkflowStepInstance.outputData  (Galaxy API response)
      //  "input"   → WorkflowStepInstance.inputData   (transformed request sent to insurer API)
      //  "context" → WorkflowInstance.contextData     (raw original user input, saved at journey start)
      let sourceData: Record<string, any>;

      switch (source.sourceType) {
        case "output":
          sourceData = sourceStepInstance.outputData as Record<string, any>;
          break;

        case "input":
          sourceData = sourceStepInstance.inputData as Record<string, any>;
          break;

        case "context":
          sourceData =
            sourceStepInstance.workflowInstance?.contextData as Record<
              string,
              any
            >;
          break;

        default:
          // Fallback to output for backwards-compat
          this.logger.warn(
            `Unknown sourceType "${source.sourceType}", falling back to "output"`,
            { stepCode: workflowStep.stepCode },
          );
          sourceData = sourceStepInstance.outputData as Record<string, any>;
      }

      if (!sourceData) {
        throw new Error(
          `Source data is empty for sourceType "${
            source.sourceType || "output"
          }" in step instance "${
            sourceStepInstance.id
          }"`,
        );
      }

      const preparedContext = { ...workFlowInPut };

      if (mappings && Array.isArray(mappings)) {
        for (const mapping of mappings) {
          const { from, to } = mapping;
          const value = this.getValueByPath(sourceData, from);
          if (value !== undefined) {
            this.setValueByPath(preparedContext, to, value);
          }
        }
      } else {
        // If no specific mappings, we might want to merge the entire object?
        // Risky, better to require mappings or have a "mergeAll" flag
        if (config.mergeAll === true) {
          Object.assign(preparedContext, sourceData);
        }
      }

      this.logger.log("Context prepared successfully", {
        stepCode: workflowStep.stepCode,
        mappedFieldsCount: mappings?.length || 0,
      });

      return {
        success: true,
        outputData: preparedContext,
        metadata: {
          duration: Date.now() - startTime,
          sourceWorkflowInstanceId: sourceStepInstance.workflowInstanceId,
          sourceStepInstanceId: sourceStepInstance.id,
        },
      };
    } catch (error) {
      this.logger.error("Context preparation failed", {
        stepCode: workflowStep.stepCode,
        error: error.message,
      });

      return {
        success: false,
        error: {
          code: "PREPARE_CONTEXT_ERROR",
          message: error.message,
        },
      };
    }
  }

  private getValueByPath(obj: any, path: string): any {
    if (!path || obj == null) return obj;

    // Normalize path: convert "arr[0]" or "arr[*]" to "arr.0" or "arr.*"
    const normalizedPath = path
      .replace(/\[(\d+|\*)\]/g, ".$1")
      .replace(/^\./, "");
    const parts = normalizedPath.split(".").filter((p) => p !== "");

    let current = obj;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];

      // If we encounter a wildcard, project the remaining path over the array
      if (part === "*") {
        if (!Array.isArray(current)) {
          this.logger.warn(
            `Path contains [*] but current value is not an array`,
            { path },
          );
          return undefined;
        }

        const remainingPath = parts.slice(i + 1).join(".");
        // Recursive call to map each item in the array
        return current.map((item) => this.getValueByPath(item, remainingPath));
      }

      if (current == null || typeof current !== "object") return undefined;
      current = current[part];
    }

    return current;
  }

  private setValueByPath(obj: any, path: string, value: any): void {
    if (!path) return;

    // Normalize path for the setter too
    const normalizedPath = path.replace(/\[(\d+)\]/g, ".$1").replace(/^\./, "");
    const parts = normalizedPath.split(".").filter((p) => p !== "");

    let current = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in current)) {
        current[part] = {};
      }
      current = current[part];
    }
    current[parts[parts.length - 1]] = value;
  }
}
