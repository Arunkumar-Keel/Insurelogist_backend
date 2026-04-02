declare module '@grpc/reflection' {
  import { Server } from '@grpc/grpc-js';
  import { PackageDefinition } from '@grpc/proto-loader';

  export class ReflectionService {
    constructor(packageDefinition: PackageDefinition);
    addToServer(server: Server): void;
  }
}
