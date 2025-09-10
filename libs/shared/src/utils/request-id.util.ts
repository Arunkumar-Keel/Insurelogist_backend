export class RequestIdUtil {
  static generate(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 11);
    return `req-${timestamp}-${random}`;
  }

  static isValid(requestId: string): boolean {
    return /^req-[a-z0-9]+-[a-z0-9]+$/.test(requestId);
  }
}
