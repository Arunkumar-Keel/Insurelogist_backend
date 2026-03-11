import { getValue } from "../../transform/utils/path-utils";

export  function resolveArrayField(
    data: Record<string, any>,
    arrayPath: string,
    filters?: Record<string, any>,
    returnField?: string,
  ): any {
    const arr = getValue(data, arrayPath);
    if (!Array.isArray(arr)) return null;
    const filtered = arr.filter((item) =>
      Object.entries(filters || {}).every(([k, v]) => item[k] === v),
    );
    if (!filtered.length) return null;
    return returnField ? filtered[0][returnField] : filtered[0];
  }