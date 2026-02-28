import { SafeError } from "../types/transform.types";

export async function safeCall<T>(
  fn: () => Promise<T>,
  stage: string,
  value?: any,
): Promise<T | SafeError> {
  try {
    const res = await fn();

    if (!res) {
      return {
        stage,
        fieldPath: "",
        message: `Invalid ${stage.toLowerCase()}`,
        value: value ?? null,
      };
    }

    return res;
  } catch (err: any) {
    return {
      stage,
      fieldPath: "",
      message: `Error at ${stage.toLowerCase()}: ${
        err?.message || "unknown"
      }`,
      value: value ?? null,
    };
  }
}

export function isSafeError(val: any): val is SafeError {
  return (
    val &&
    typeof val === "object" &&
    "stage" in val
  );
}