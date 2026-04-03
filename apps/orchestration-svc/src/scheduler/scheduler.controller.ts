// scheduler.grpc.controller.ts
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { SchedulerService } from './scheduler.service';

@Controller()
export class SchedulerGrpcController {
  constructor(private readonly schedulerService: SchedulerService) {}

  @GrpcMethod('OrchestrationService', 'TriggerKeyRotation')
  async triggerKeyRotation(data: { auth_config_id: string }) {
    const result = await this.schedulerService.triggerKeyRotationManually(
      data.auth_config_id,
    );
    
    return {
      success: result.success,
      message: result.message,
    };
  }
}