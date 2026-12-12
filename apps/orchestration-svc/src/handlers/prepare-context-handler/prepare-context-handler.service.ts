import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { ResponseFactory } from "@app/shared";

@Injectable()
export class PrepareContextHandler {
  private readonly logger = new Logger(PrepareContextHandler.name);

  constructor(private readonly prisma: PrismaService) { }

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
      // Changes made for Liberty: handle double-stringified step config JSON safely
      let config =
        typeof workflowStep.config === "string"
          ? JSON.parse(workflowStep.config)
          : workflowStep.config || {};
      if (typeof config === "string") {
        try {
          config = JSON.parse(config);
        } catch {
          // ignore
        }
      }

      this.logger.log(
        `Executing PREPARE_CONTEXT for step: ${workflowStep.stepCode}`,
        {
          stepInstanceId: workflowStepInstance.id,
        },
      );

      const { source, sources, mappings } = config;
      const sourceList = sources ?? (source ? [source] : []);

      if (!sourceList.length) {
        throw new Error("Source configuration missing in PREPARE_CONTEXT step");
      }
      // 1. Determine lookup identifiers
      let entityId =
        workFlowInPut.entityId ||
        workFlowInPut.workFlowInPut?.entityId ||
        workflowStepInstance.workflowInstance?.entityId;

      let instanceKey =
        workFlowInPut.instanceKey ||
        workFlowInPut.workFlowInPut?.instanceKey ||
        workflowStepInstance.instanceKey ||
        (workFlowInPut.quoteId && workFlowInPut.proposalId
          ? workFlowInPut.payment_id
          : workFlowInPut.quoteId ||
          workFlowInPut?.quoteNumber ||
          workFlowInPut.proposalId ||
          workFlowInPut.workFlowInPut?.quoteId ||
          workFlowInPut.workFlowInPut?.quoteNumber ||
          workFlowInPut.workFlowInPut?.proposalId) ||
        workFlowInPut.payment_id ||
        workFlowInPut.workFlowInPut?.payment_id;

      // If entityId or instanceKey are missing from in-memory objects, load from parent workflowInstance
      if (
        (!entityId || !instanceKey) &&
        workflowStepInstance.workflowInstanceId
      ) {
        const parentWfInstance = await this.prisma.workflowInstance.findUnique({
          where: { id: workflowStepInstance.workflowInstanceId },
          select: { entityId: true, instanceKey: true },
        });
        if (parentWfInstance) {
          if (!entityId) entityId = parentWfInstance.entityId;
          if (!instanceKey) instanceKey = parentWfInstance.instanceKey;
        }
      }

      if (!entityId && !instanceKey) {
        throw new Error(
          "No entityId or instanceKey found to search for previous context",
        );
      }

      const mergedSourceData: Record<string, any> = {};
      let primarySourceStepInstance: any = null;

      for (const src of sourceList) {
        const orConditions: any[] = [];

        const rawKey =
          instanceKey ||
          mergedSourceData.payment_id ||
          mergedSourceData.paymentId ||
          mergedSourceData.instanceKey;
        const effectiveKey =
          rawKey !== undefined && rawKey !== null && rawKey !== ""
            ? String(rawKey)
            : undefined;

        if (effectiveKey) {
          orConditions.push({ instanceKey: effectiveKey });
          orConditions.push({
            workflowInstance: {
              instanceKey: effectiveKey,
              ...(src.workflowCode
                ? {
                  workflowDefinition: {
                    code: src.workflowCode,
                  },
                }
                : {}),
            },
          });
          orConditions.push({
            workflowInstance: {
              entityId: effectiveKey,
              ...(src.workflowCode
                ? {
                  workflowDefinition: {
                    code: src.workflowCode,
                  },
                }
                : {}),
            },
          });
        }

        if (entityId) {
          orConditions.push({
            workflowInstance: {
              entityId,
              ...(src.workflowCode
                ? {
                  workflowDefinition: {
                    code: src.workflowCode,
                  },
                }
                : {}),
            },
          });
        }

        this.logger.debug(
          `Searching for source step: ${src.stepCode} in workflow: ${src.workflowCode || "any"
          }`,
          { entityId, instanceKey },
        );

        const sourceStepInstance =
          await this.prisma.workflowStepInstance.findFirst({
            where: {
              stepStatus: "completed",
              OR: orConditions,

              step: src.stepCode
                ? {
                  stepCode: src.stepCode,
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
                  contextData: true,
                },
              },
            },
          });

        if (!sourceStepInstance) {
          const isMandatory =
            sourceList.length === 1
              ? config.mandatory === true
              : src.mandatory === true;

          if (isMandatory) {
            return {
              success: false,
              error: {
                code: "SOURCE_CONTEXT_NOT_FOUND",
                message: `Mandatory source context not found for ${src.workflowCode || "any"
                  } : ${src.stepCode || "any"}`,
              },
            };
          }

          continue;
        }

        if (!primarySourceStepInstance) {
          primarySourceStepInstance = sourceStepInstance;
        }

        let sourceDataRaw: any;

        switch (src.sourceType) {
          case "input":
            sourceDataRaw = sourceStepInstance.inputData;
            break;

          case "context":
            sourceDataRaw = sourceStepInstance.workflowInstance?.contextData;
            break;

          case "output":
          default:
            const wfCtx =
              typeof sourceStepInstance.workflowInstance?.contextData === "string"
                ? JSON.parse(sourceStepInstance.workflowInstance.contextData)
                : sourceStepInstance.workflowInstance?.contextData || {};
            const stepOut =
              typeof sourceStepInstance.outputData === "string"
                ? JSON.parse(sourceStepInstance.outputData)
                : sourceStepInstance.outputData || {};
            sourceDataRaw = { ...wfCtx, ...stepOut };
            break;
        }

        if (!sourceDataRaw) {
          continue;
        }

        let sourceData: Record<string, any>;

        if (typeof sourceDataRaw === "string") {
          try {
            sourceData = JSON.parse(sourceDataRaw);
          } catch {
            sourceData = sourceDataRaw as any;
          }
        } else {
          sourceData = sourceDataRaw;
        }

        for (const [key, value] of Object.entries(sourceData)) {
          if (!(key in mergedSourceData)) {
            mergedSourceData[key] = value;
          }
        }
      }

      if (!primarySourceStepInstance) {
        return {
          success: true,
          outputData: workFlowInPut,
          message: "No source context found",
        };
      }

      const rawInput =
        workFlowInPut.workFlowInPut &&
          typeof workFlowInPut.workFlowInPut === "object"
          ? workFlowInPut.workFlowInPut
          : workFlowInPut;
      const preparedContext = { ...rawInput };
      let mappedCount = 0;

      if (config.mergeAll === true) {
        Object.assign(preparedContext, mergedSourceData);
        mappedCount += Object.keys(mergedSourceData).length;
      }

      if (mappings && Array.isArray(mappings)) {
        const mappedTargets = new Set<string>();
        for (const mapping of mappings) {
          const { from, to } = mapping;
          if (mappedTargets.has(to)) {
            continue;
          }
          const value = this.getValueByPath(mergedSourceData, from);
          if (value !== undefined && value !== null && value !== "") {
            this.setValueByPath(preparedContext, to, value);
            mappedTargets.add(to);
            mappedCount++;
          } else {
            this.logger.debug(`Mapping field not found in source: ${from}`, {
              stepCode: workflowStep.stepCode,
            });
          }
        }
      }

      // Changes made for Liberty: keep fresh non-empty workflow input fields over stale source context when mergeAll is enabled
      if (config.mergeAll === true && rawInput && typeof rawInput === "object") {
        for (const [k, v] of Object.entries(rawInput)) {
          if (v !== undefined && v !== null && v !== "") {
            preparedContext[k] = typeof v === "string" ? v.trim() : v;
          }
        }
      }

      this.logger.log("Context prepared successfully", {
        stepCode: workflowStep.stepCode,
        mappedFieldsCount: mappedCount,
        sourceInstanceId: primarySourceStepInstance?.id,
      });

      // Persist the prepared context back to the workflow instance record for downstream observability
      await this.prisma.workflowInstance
        .update({
          where: { id: workflowStepInstance.workflowInstanceId },
          data: { contextData: preparedContext as any },
        })
        .catch((err) =>
          this.logger.warn(
            `Failed to persist context to database: ${err.message}`,
          ),
        );

      return {
        success: true,
        outputData: preparedContext,
        metadata: {
          duration: Date.now() - startTime,
          sourceWorkflowInstanceId:
            primarySourceStepInstance?.workflowInstanceId,
          sourceStepInstanceId: primarySourceStepInstance?.id,
          mappedFieldsCount: mappedCount,
          sourceCount: sourceList.length,
        },
      };
    } catch (error) {
      this.logger.error("Context preparation failed", {
        stepCode: workflowStep.stepCode,
        error: error.message,
        stack: error.stack,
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
    if (!path || obj == null) return;

    const normalizedPath = path
      .replace(/\[(\d+|\*)\]/g, ".$1")
      .replace(/^\./, "");
    const parts = normalizedPath.split(".").filter((p) => p !== "");

    let current = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];

      // Handle wildcard projection in target path
      if (part === "*") {
        if (Array.isArray(current) && Array.isArray(value)) {
          const remainingPath = parts.slice(i + 1).join(".");
          for (let idx = 0; idx < current.length; idx++) {
            if (value[idx] !== undefined) {
              this.setValueByPath(current[idx], remainingPath, value[idx]);
            }
          }
          return;
        }
      }

      const nextPart = parts[i + 1];
      const nextIsIndex = /^\d+$/.test(nextPart) || nextPart === "*";

      if (!(part in current) || current[part] == null) {
        current[part] = nextIsIndex ? [] : {};
      }
      current = current[part];
    }

    const lastPart = parts[parts.length - 1];
    if (lastPart === "*") {
      if (Array.isArray(current) && Array.isArray(value)) {
        for (let idx = 0; idx < current.length; idx++) {
          if (value[idx] !== undefined) {
            current[idx] = value[idx];
          }
        }
        return;
      }
    }
    current[lastPart] = value;
  }
}
