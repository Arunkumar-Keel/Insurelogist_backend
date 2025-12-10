import { Controller, Get } from '@nestjs/common';
import { InsurelogistSvcService } from './insurelogist-svc.service';

@Controller()
export class InsurelogistSvcController {
  constructor(private readonly insurelogistSvcService: InsurelogistSvcService) {}

  @Get()
  getHello(): string {
    return this.insurelogistSvcService.getHello();
  }
}
