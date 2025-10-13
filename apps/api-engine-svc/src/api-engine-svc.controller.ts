import { Controller, Get } from '@nestjs/common';
import { ApiEngineSvcService } from './api-engine-svc.service';

@Controller()
export class ApiEngineSvcController {
  constructor(private readonly apiEngineSvcService: ApiEngineSvcService) {}

  @Get()
  getHello(): string {
    return this.apiEngineSvcService.getHello();
  }
}
