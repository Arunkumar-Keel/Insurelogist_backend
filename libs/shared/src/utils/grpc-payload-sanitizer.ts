export function sanitizeGrpcPayload<T extends Record<string, any>>(payload: T): T {
  const cleaned: any = { ...payload };

  Object.keys(cleaned).forEach(key => {
    if (cleaned[key] === "") {
      cleaned[key] = undefined;
    }
  });

  return cleaned;
}
