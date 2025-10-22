import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditSvcService {
  getHello(): string {
    return 'Hello World!';
  }
}
