import { Injectable } from '@nestjs/common';

@Injectable()
export class OrchestrationSvcService {
  getHello(): string {
    return 'Hello World!';
  }
}
