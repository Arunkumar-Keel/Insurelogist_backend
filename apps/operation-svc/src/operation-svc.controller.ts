import { Controller, Get } from '@nestjs/common';
import { OperationSvcService } from './operation-svc.service';

@Controller()
export class OperationSvcController {
  constructor(private readonly operationSvcService: OperationSvcService) {}

  @Get()
  getHello(): string {
    return this.operationSvcService.getHello();
  }
}
