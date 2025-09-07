import { Controller, Get } from '@nestjs/common';
import { MasterManagementService } from './master-management.service';

@Controller()
export class MasterManagementController {
  constructor(private readonly masterManagementService: MasterManagementService) {}

  @Get()
  getHello(): string {
    return this.masterManagementService.getHello();
  }
}
