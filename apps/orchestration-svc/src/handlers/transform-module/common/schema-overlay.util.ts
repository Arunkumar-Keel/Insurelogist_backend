
export function buildNestedOverlay(
  flatOrder: string[] | Record<string, any>,
  overlayConfig?: any,
): any {
  const result: any = {};

  if (Array.isArray(flatOrder)) {
    result.__order = flatOrder;
    return result;
  }

  const stripRoot = overlayConfig?.rootPrefix === true;

  for (const path of Object.keys(flatOrder)) {
    let normalised = stripRoot ? path.replace(/^Root\.?/, "") : path;

    // "root" is a reserved key meaning top-level order
    if (normalised === "root") {
      result.__order = flatOrder[path];
      continue;
    }

    const segments = normalised ? normalised.split(".") : [];

    if (segments.length === 0) {
      result.__order = flatOrder[path];
      continue;
    }

    let current = result;
    for (let i = 0; i < segments.length; i++) {
      const key = segments[i];
      if (!current[key]) current[key] = {};
      if (i === segments.length - 1) {
        current[key].__order = flatOrder[path];
      } else {
        current = current[key];
      }
    }
  }

  return result;
}

export function reorderByOverlay(data: any, template: any): any {
  if (!data || typeof data !== "object") return data;

  if (Array.isArray(data)) {
    return data.map((item) => reorderByOverlay(item, template));
  }

  // If template has a __rootKey, check if data is wrapped or flat
  const rootKey = template?.__rootKey;
  if (rootKey) {
    if (Object.prototype.hasOwnProperty.call(data, rootKey)) {
      // Data IS wrapped — reorder the inner object, return wrapped
      const inner = reorderByOverlay(data[rootKey], { ...template, __rootKey: undefined });
      return { [rootKey]: inner };
    } else {
      // Data is FLAT — apply template directly to flat data
      return reorderByOverlay(data, { ...template, __rootKey: undefined });
    }
  }

  const orderKeys: string[] = Array.isArray(template?.__order)
    ? template.__order
    : [];

  const ordered: any = {};

  // Keys specified in __order first
  for (const key of orderKeys) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      ordered[key] = reorderByOverlay(data[key], template?.[key] || {});
    }
  }

  // Remaining keys not in __order
  for (const key of Object.keys(data)) {
    if (!Object.prototype.hasOwnProperty.call(ordered, key)) {
      ordered[key] = reorderByOverlay(data[key], template?.[key] || {});
    }
  }

  return ordered;
}