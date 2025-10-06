import { Injectable } from '@nestjs/common';

@Injectable()
export class OperationSvcService {
  getHello(): string {
    return 'Hello World!';
  }
}
