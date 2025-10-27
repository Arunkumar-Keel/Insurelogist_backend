import { Controller, Get } from '@nestjs/common';
import { AuditSvcService } from './audit-svc.service';

@Controller()
export class AuditSvcController {
  constructor(private readonly auditSvcService: AuditSvcService) {}

  @Get()
  getHello(): string {
    return this.auditSvcService.getHello();
  }
}
