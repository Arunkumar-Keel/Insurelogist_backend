import { Controller, Get } from '@nestjs/common';
import { OrchestrationSvcService } from './orchestration-svc.service';

@Controller()
export class OrchestrationSvcController {
  constructor(private readonly orchestrationSvcService: OrchestrationSvcService) {}

  @Get()
  getHello(): string {
    return this.orchestrationSvcService.getHello();
  }
}
