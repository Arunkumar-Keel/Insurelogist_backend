import { Injectable } from '@nestjs/common';

@Injectable()
export class MasterManagementService {
  getHello(): string {
    return 'Hello World!';
  }
}
