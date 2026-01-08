export function flattenPaths(obj: any, prefix: string = '', result: string[] = []): string[] {
  if (!obj || typeof obj !== 'object') return result;

  for (const key of Object.keys(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    result.push(path);

    if (typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
      flattenPaths(obj[key], path, result);
    }
  }

  return result;
}

export function getValue(obj: any, path: string): any {
  if (!obj || !path) return undefined;

  const normalized = path.replace(/\[(\d+)\]/g, '.$1');
  const keys = normalized.split('.');

  let current = obj;
  for (const k of keys) {
    if (current == null) return undefined;
    if (Array.isArray(current)) {
      const index = Number(k);
      if (isNaN(index)) return undefined;
      current = current[index];
    } else {
      current = current[k];
    }
  }

  return current;
}

// export function normalizeFieldPath(path: string, internalData: any): string {
//   if (!path) return path;

//   const normalized = path.replace(/\[(\d+)\]/g, '.$1');
//   const parts = normalized.split('.');

//   for (let i = 0; i < parts.length; i++) {
//     const sub = parts.slice(i).join('.');
//     if (getValue(internalData, sub) !== undefined) return sub;
//   }

//   const leaf = parts[parts.length - 1];
//   const allPaths = flattenPaths(internalData);
//   return allPaths.find(p => p.endsWith(`.${leaf}`) || p === leaf) || path;
// }
export function normalizeFieldPath(path: string, internalData: any): string {
  if (!path) return path;

  const normalized = path.replace(/\[(\d+)\]/g, '.$1');
  const parts = normalized.split('.');

  // First, try exact match
  for (let i = 0; i < parts.length; i++) {
    const sub = parts.slice(i).join('.');
    if (getValue(internalData, sub) !== undefined) return sub;
  }

  // If exact match fails, try case-insensitive search
  const allPaths = flattenPaths(internalData);
  
  // Try to match the leaf (last part) case-insensitively
  const leaf = parts[parts.length - 1];
  const matchedPath = allPaths.find(p => {
    const pathLeaf = p.split('.').pop();
    // Check both pathLeaf and leaf exist before comparing
    return pathLeaf && leaf && pathLeaf.toLowerCase() === leaf.toLowerCase();
  });

  return matchedPath || path;
}