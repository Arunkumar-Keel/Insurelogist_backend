import { Injectable } from '@nestjs/common';

@Injectable()
export class ApiEngineSvcService {
  getHello(): string {
    return 'Hello World!';
  }
}
