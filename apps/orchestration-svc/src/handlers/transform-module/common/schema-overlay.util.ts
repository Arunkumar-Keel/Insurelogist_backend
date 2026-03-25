export function buildNestedOverlay(flatOrder: string[] | Record<string, any>, overlayConfig?: any): any {
  const result: any = {};

  if (Array.isArray(flatOrder)) {
    result.__order = flatOrder;
    return result;
  }

  // rootPrefix: true means "Root" is just a naming convention, not a real key
  // rootPrefix: false (default) means "Root" is an actual key in the payload
  const stripRoot = overlayConfig?.rootPrefix === true;

  for (const path of Object.keys(flatOrder)) {
    const normalised = stripRoot ? path.replace(/^Root\.?/, "") : path;
    const keys = normalised ? normalised.split(".") : [];

    if (keys.length === 0) {
      result.__order = flatOrder[path];
      continue;
    }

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
  const orderKeys: string[] = Array.isArray(template?.__order)
    ? template.__order
    : [];

  for (const key of orderKeys) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      ordered[key] = reorderByOverlay(data[key], template?.[key] || {});
    }
  }

  for (const key of Object.keys(data)) {
    if (!Object.prototype.hasOwnProperty.call(ordered, key)) {
      ordered[key] = reorderByOverlay(data[key], template?.[key] || {});
    }
  }

  return ordered;
}
