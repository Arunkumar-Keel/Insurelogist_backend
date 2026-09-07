/**
 * PATH UTILITIES
 * Handle nested path operations for field mapping
 */

/**
 * Get value from nested object using dot notation
 * Supports array index notation: "Root.members[0].name"
 * 
 * @example
 * getValue({ a: { b: { c: 1 } } }, "a.b.c") // 1
 * getValue({ arr: [{ id: 1 }, { id: 2 }] }, "arr[0].id") // 1
 */
export function getValue(obj: any, path: string): any {
  if (!obj || !path) return undefined;

  // Normalize array notation: "arr[0]" → "arr.0", "[0].id" → "0.id"
  const normalized = path.replace(/^\[(\d+)\]/, '$1').replace(/\[(\d+)\]/g, '.$1');
  const keys = normalized.split('.').filter((k) => k !== "");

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

/**
 * Set value at nested path, creating intermediate objects if needed
 */
export function setValue(obj: any, path: string, value: any): void {
  if (!path) return;

  const parts = path.split(".");
  let current = obj;

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!current[part] || typeof current[part] !== "object") {
      current[part] = {};
    }
    current = current[part];
  }

  current[parts[parts.length - 1]] = value;
}

/**
 * Flatten all paths in an object to array
 * Returns all possible dot-notation paths
 * 
 * @example
 * flattenPaths({ a: { b: 1, c: 2 }, d: 3 })
 * // ["a", "a.b", "a.c", "d"]
 */
export function flattenPaths(
  obj: any,
  prefix: string = '',
  result: string[] = []
): string[] {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return result;
  }

  for (const key of Object.keys(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    result.push(path);

    // Recurse for nested objects (not arrays)
    if (typeof obj[key] === 'object' && !Array.isArray(obj[key]) && obj[key] !== null) {
      flattenPaths(obj[key], path, result);
    }
  }

  return result;
}

/**
 * Normalize field path to match actual data structure
 * Tries exact match first, then case-insensitive fallback
 * 
 * Use case: Field mapping path might be "Root.members[*].memberDetails.gender"
 * but actual data has "Root.members[0].memberdetails.gender" (different case)
 * This function finds the correct path
 * 
 * @example
 * const data = { basicDetails: { proposerPinCode: "600019" } };
 * normalizeFieldPath("basicdetails.proposerpincode", data)
 * // "basicDetails.proposerPinCode"
 */
export function normalizeFieldPath(path: string, internalData: any): string {
  if (!path) return path;

  // Step 1: Try exact match on the path as-is
  if (getValue(internalData, path) !== undefined) {
    return path;
  }

  // Step 2: Normalize array notation for searching
  const normalized = path.replace(/\[(\d+)\]/g, '.$1').replace(/\[\*\]/g, '');
  const parts = normalized.split('.').filter(p => p);

  // Step 3: Try to find exact match from right to left
  // (useful when path has wrong parent but correct child)
  for (let i = 0; i < parts.length; i++) {
    const subPath = parts.slice(i).join('.');
    if (getValue(internalData, subPath) !== undefined) {
      return subPath;
    }
  }

  // Step 4: Get all paths in the data
  const allPaths = flattenPaths(internalData);

  // Step 5: Try case-insensitive match on the leaf (last part)
  const leaf = parts[parts.length - 1];
  if (leaf) {
    const matchedPath = allPaths.find(p => {
      const pathLeaf = p.split('.').pop();
      // Both must exist before comparing
      return pathLeaf && pathLeaf.toLowerCase() === leaf.toLowerCase();
    });

    if (matchedPath && getValue(internalData, matchedPath) !== undefined) {
      return matchedPath;
    }
  }

  // Step 6: Fallback - return original path
  return path;
}

/**
 * Extract array from path, handling [*] notation
 * 
 * @example
 * extractArray({ members: [{ id: 1 }, { id: 2 }] }, "members")
 * // [{ id: 1 }, { id: 2 }]
 */
export function extractArray(obj: any, path: string): any[] {
  if (!obj || !path) return [];

  // Remove array notation for lookup
  const cleanPath = path
    .replace(/\[\*\]/g, '')
    .replace(/\[\d+\]/g, '')
    .split('.')
    .filter(p => p);

  let current = obj;
  for (const segment of cleanPath) {
    if (current && typeof current === 'object') {
      current = current[segment];
    } else {
      return [];
    }
  }

  return Array.isArray(current) ? current : [];
}

/**
 * Deep clone an object (simple version, doesn't handle functions/symbols)
 */
export function deepClone(obj: any): any {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => deepClone(item));
  }

  const cloned: any = {};
  for (const key of Object.keys(obj)) {
    cloned[key] = deepClone(obj[key]);
  }
  return cloned;
}