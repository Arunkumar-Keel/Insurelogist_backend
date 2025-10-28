import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuditSvcService } from './audit-svc.service';
import { CreateAuditLogDto } from './dto/audit-log.dto';

@Controller()
export class AuditSvcController {
  constructor(private readonly auditSvcService: AuditSvcService) {}

  @MessagePattern('create_audit_log')
  async handleCreateAuditLog(@Payload() dto: CreateAuditLogDto) {
    console.log('📥 Received audit log message:', dto);
    return await this.auditSvcService.createAuditLog(dto);
  }
}
