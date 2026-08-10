import { Injectable, Inject } from '@nestjs/common';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';
import type { Logger } from 'pino';

@Injectable()
export class WorkflowJourneyGatewayService {
  constructor(
    private readonly grpcValidator: DynamicGrpcValidationService,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {}

  async getNextWorkflow(query: {
    gProductId: string;
    currentWorkflowCode: string;
    gInsurerId?: string;
    gSubProductId?: string;
  }) {
    return this.grpcValidator.execute(
      'orchestration',
      'GetNextWorkflowInJourney',
      query,
    );
  }

  async getJourneyById(id: string) {
    return this.grpcValidator.execute(
      'orchestration',
      'ListWorkflowJourneys',
      { id, limit: 1 },
    );
  }

  async listJourneys(query: any) {
    return this.grpcValidator.execute(
      'orchestration',
      'ListWorkflowJourneys',
      query,
    );
  }

  async createJourney(body: any) {
    return this.grpcValidator.execute(
      'orchestration',
      'CreateWorkflowJourney',
      body,
    );
  }

  async updateJourney(id: string, body: any) {
    return this.grpcValidator.execute(
      'orchestration',
      'UpdateWorkflowJourney',
      { id, ...body },
    );
  }

  async deleteJourney(id: string) {
    return this.grpcValidator.execute(
      'orchestration',
      'DeleteWorkflowJourney',
      { id },
    );
  }
}
