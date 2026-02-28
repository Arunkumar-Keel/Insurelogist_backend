export function buildNestedOverlay(flatOrder: Record<string, any>): any {
  const result: any = {};

  for (const path of Object.keys(flatOrder)) {
    const keys = path.split(".");
    let current = result;

    keys.forEach((key, index) => {
      if (!current[key]) current[key] = {};

      if (index === keys.length - 1) {
        current[key].__order = flatOrder[path];
      } else {
        current = current[key];
      }
    });
  }

  return result;
}

export function reorderByOverlay(data: any, template: any): any {
  if (!data || typeof data !== "object") return data;

  if (Array.isArray(data)) {
    return data.map((item) => reorderByOverlay(item, template));
  }

  const ordered: any = {};
  const orderKeys: string[] = template?.__order || [];

  // First: ordered keys
  for (const key of orderKeys) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      ordered[key] = reorderByOverlay(data[key], template?.[key] || {});
    }
  }

  // Then: remaining keys
  for (const key of Object.keys(data)) {
    if (!Object.prototype.hasOwnProperty.call(ordered, key)) {
      ordered[key] = reorderByOverlay(data[key], template?.[key] || {});
    }
  }

  return ordered;
}