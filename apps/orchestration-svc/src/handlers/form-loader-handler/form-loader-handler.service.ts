import { Inject, Injectable, Logger, OnModuleInit } from "@nestjs/common";
import type { ClientGrpc } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";

import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class FormLoaderHandler implements OnModuleInit {
  private readonly logger = new Logger(FormLoaderHandler.name);
  private apiEngineService: any;

  constructor(
    @Inject("API_ENGINE") private readonly client: ClientGrpc,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    this.apiEngineService = this.client.getService<any>("ApiEngineService");
  }

  async execute(_stepInstance: any, step: any, workFlowInPut: any) {
    this.logger.debug(`Executing FormLoaderHandler for step: ${step.stepCode}`);

    try {
      const iRegistryId =
        workFlowInPut.iRegistryId || workFlowInPut.proposer?.iRegistryId;
      const gProductId =
        workFlowInPut.gProductId || step.workflowDefinition?.gProductId;

      const config = step.config as any;
      const formCategory = config?.formCategory || "PROPOSAL";

      // Pattern: Load WorkflowBinding for 'FORM' type, similar to API_CALL
      const binding = await this.prisma.workflowBinding.findFirst({
        where: {
          workflowStepId: step.id,
          bindingType: {
            code: "FORM",
          },
          isActive: true,
          isDeleted: false,
        },
      });

      if (!binding) {
        throw new Error(
          `No FORM binding found in workflow_bindings for step: ${step.stepCode} (${step.id})`,
        );
      }

      // The bindingId from WorkflowBinding is our logical key for the form
      const bindingKey = binding.bindingId;

      if (!iRegistryId) {
        throw new Error("iRegistryId not found in workflow input");
      }

      this.logger.log(
        `Loading form for iRegistryId: ${iRegistryId}, bindingKey: ${bindingKey} (via binding: ${!!binding})`,
      );

      const response: any = await firstValueFrom(
        this.apiEngineService.LoadForm({
          iRegistryId,
          gProductId,
          bindingKey,
          workflowStepId: step.id,
          environment: "prod",
        }),
      );

      return {
        success: true,
        outputData: {
          ...workFlowInPut,
          formDefinition: {
            jsonSchema: JSON.parse(response.jsonSchema),
            uiSchema: JSON.parse(response.uiSchema),
            templateId: response.templateId,
            blueprintId: response.blueprintId,
            version: response.version,
            sections: response.sections,
            validationRules: response.validationRules
              ? JSON.parse(response.validationRules)
              : null,
            conditionalLogic: response.conditionalLogic
              ? JSON.parse(response.conditionalLogic)
              : null,
          },
        },
        error: null,
      };
    } catch (error) {
      this.logger.error(`Form loading failed: ${error.message}`, error.stack);
      return {
        success: false,
        outputData: null,
        error: {
          code: "FORM_LOAD_ERROR",
          message: error.message,
        },
      };
    }
  }
}
