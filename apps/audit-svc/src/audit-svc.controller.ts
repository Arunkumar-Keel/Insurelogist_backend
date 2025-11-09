import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuditSvcService } from './audit-svc.service';
import { CreateAuditLogDto, CreateThirdpartyAuditDto } from './dto/audit-log.dto';

@Controller()
export class AuditSvcController {
  constructor(private readonly auditSvcService: AuditSvcService) {}

  @MessagePattern('create_audit_log')
  async handleCreateAuditLog(@Payload() dto: CreateAuditLogDto) {
    return await this.auditSvcService.createAuditLog(dto);
  }
  
  @MessagePattern('create_thirdparty_audit_log')
async handleCreateThirdpartyAuditLog(@Payload() dto: CreateThirdpartyAuditDto) {
  return await this.auditSvcService.createThirdpartyAuditLog(dto);
}

}
