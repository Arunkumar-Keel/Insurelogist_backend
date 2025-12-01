export function safeJsonParse<T = any>(value: string | object | null | undefined): T | null {
  try {
    // If it's already an object, return as-is
    if (typeof value === 'object' && value !== null) {
      return value as T;
    }

    if (typeof value === 'string') {
      return JSON.parse(value) as T;
    }

    // Anything else just return null
    return null;
  } catch (error) {
    console.error('❌ Failed to parse JSON:', error);
    return null;
  }
}
