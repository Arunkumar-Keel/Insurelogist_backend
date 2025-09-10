export class ServiceInfoUtil {
  static getServiceName(): string {
    return process.env.SERVICE_NAME || 'unknown-service';
  }

  static getServiceVersion(): string {
    return process.env.SERVICE_VERSION || '1.0.0';
  }

  static getServicePort(): number {
    return parseInt(process.env.SERVICE_PORT || '3000', 10);
  }

  static getEnvironment(): string {
    return process.env.NODE_ENV || 'development';
  }
}
