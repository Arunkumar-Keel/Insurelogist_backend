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
        workFlowInPut?.quoteNumber ||
        workFlowInPut.proposalId;

      if (!entityId) {
        throw new Error("No entityId found to search for previous context");
      }

      // 2. Search for the source step instance
      // We look for the MOST RECENT successful step instance that matches our criteria
const orConditions: any[] = [];

if (instanceKey) {
  orConditions.push({ instanceKey });
}

if (entityId) {
  orConditions.push({
    workflowInstance: { entityId },
  });
}

this.logger.debug(
  `Searching for source step: ${source.stepCode} in workflow: ${
    source.workflowCode || "any"
  }`,
  { entityId, instanceKey }
);

const sourceStepInstance =
  await this.prisma.workflowStepInstance.findFirst({
    where: {
      stepStatus: "completed",
      OR: orConditions,

      workflowInstance: {
        workflowDefinition: source.workflowCode
          ? { code: source.workflowCode }
          : undefined,
      },

      step: source.stepCode
        ? { stepCode: source.stepCode }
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
          contextData: true,
        },
      },
    },
  });
  console.log(sourceStepInstance,"sourceStepInstancesourceStepInstance")
      if (!sourceStepInstance) {
        this.logger.warn("Source step instance not found for context preparation", {
          entityId,
          instanceKey,
          sourceConfig: source
        });
        
        // If mandatory, we should fail
        if (config.mandatory === true) {
           return {
             success: false,
             error: {
               code: "SOURCE_CONTEXT_NOT_FOUND",
               message: `Mandatory source context not found for ${source.workflowCode || 'any'} : ${source.stepCode || 'any'}`
             }
           };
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
       let sourceDataRaw: any;

      switch (source.sourceType) {
        case "input":
          sourceDataRaw = sourceStepInstance.inputData;
          break;
        case "context":
          sourceDataRaw =
            sourceStepInstance.workflowInstance?.contextData;
          break;
        case "output":
        default:
          sourceDataRaw = sourceStepInstance.outputData;
      }

      if (!sourceDataRaw) {
        throw new Error(
          `Source data is empty for sourceType "${
            source.sourceType || "output"
          }" in step instance "${
            sourceStepInstance.id
          }"`,
        );
      }

      // Ensure sourceData is an object
      let sourceData: Record<string, any>;
      if (typeof sourceDataRaw === 'string') {
        try {
          sourceData = JSON.parse(sourceDataRaw);
        } catch (e) {
          this.logger.warn("Source data is a string but not valid JSON; using as-is if object-like", { sourceDataRaw });
          sourceData = sourceDataRaw as any;
        }
      } else {
        sourceData = sourceDataRaw as Record<string, any>;
      }

      const preparedContext = { ...workFlowInPut };
      let mappedCount = 0;

      if (mappings && Array.isArray(mappings)) {
        for (const mapping of mappings) {
          const { from, to } = mapping;
          const value = this.getValueByPath(sourceData, from);
          
          if (value !== undefined) {
            this.setValueByPath(preparedContext, to, value);
            mappedCount++;
          } else {
            this.logger.debug(`Mapping field not found in source: ${from}`, { stepCode: workflowStep.stepCode });
          }
        }
      } else if (config.mergeAll === true) {
        Object.assign(preparedContext, sourceData);
        mappedCount = Object.keys(sourceData).length;
      }

      this.logger.log("Context prepared successfully", {
        stepCode: workflowStep.stepCode,
        mappedFieldsCount: mappedCount,
        sourceInstanceId: sourceStepInstance.id
      });

      // Persist the prepared context back to the workflow instance record for downstream observability
      await this.prisma.workflowInstance.update({
        where: { id: workflowStepInstance.workflowInstanceId },
        data: { contextData: preparedContext as any }
      }).catch(err => this.logger.warn(`Failed to persist context to database: ${err.message}`));

      return {
        success: true,
        outputData: preparedContext,
        metadata: {
          duration: Date.now() - startTime,
          sourceWorkflowInstanceId: sourceStepInstance.workflowInstanceId,
          sourceStepInstanceId: sourceStepInstance.id,
          mappedFieldsCount: mappedCount
        }
      };
    } catch (error) {
      this.logger.error("Context preparation failed", {
        stepCode: workflowStep.stepCode,
        error: error.message,
        stack: error.stack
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
