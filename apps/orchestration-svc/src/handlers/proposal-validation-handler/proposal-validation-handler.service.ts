import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class ProposalValidationHandler {
  private readonly logger = new Logger(ProposalValidationHandler.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Execute proposal validation logic
   */
  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInPut: Record<string, any>
  ): Promise<any> {
    const startTime = Date.now();
    try {
      const config = typeof workflowStep.config === 'string' 
        ? JSON.parse(workflowStep.config) 
        : workflowStep.config || {};

      this.logger.log(`Executing PROPOSAL_VALIDATION for step: ${workflowStep.stepCode}`, {
        stepInstanceId: workflowStepInstance.id
      });

      const processedData = { ...workFlowInPut };
      const iRegistryId = workFlowInPut.iRegistryId;

      // Logic for Galaxy Family Size (If Galaxy)
      if (iRegistryId === 'b6e2d4f9-1a7c-4f8e-92d5-6c3a0b7e5f21') {
        this.applyGalaxySpecificLogic(processedData);
      }

      // Standard Required Fields Validation
      if (config.rules?.includes('REQUIRED_FIELDS')) {
         this.validateRequiredFields(processedData);
      }

      return {
        success: true,
        outputData: processedData,
        metadata: {
          duration: Date.now() - startTime
        }
      };

    } catch (error) {
      this.logger.error("Proposal validation failed", {
        stepCode: workflowStep.stepCode,
        error: error.message
      });

      return {
        success: false,
        error: {
          code: "PROPOSAL_VALIDATION_ERROR",
          message: error.message
        }
      };
    }
  }

  private applyGalaxySpecificLogic(data: Record<string, any>) {
    // 1. Calculate Family Size for Galaxy (e.g. 2A, 1A1C)
    if (data.members && Array.isArray(data.members)) {
      const adults = data.members.filter(m => m.memberType === 'ADULT').length;
      const children = data.members.filter(m => m.memberType === 'CHILD' || m.memberType === 'CHILDREN').length;
      
      const familySize = `${adults}A${children > 0 ? children + 'C' : ''}`;
      data.familySize = familySize;
      this.logger.log(`Derived Galaxy FamilySize: ${familySize}`);
    }
  }

  private validateRequiredFields(data: Record<string, any>) {
    const criticalSections = ['proposer', 'bank', 'members'];
    for (const section of criticalSections) {
      if (!data[section]) {
        throw new Error(`Missing mandatory section: ${section}`);
      }
    }
  }
}
