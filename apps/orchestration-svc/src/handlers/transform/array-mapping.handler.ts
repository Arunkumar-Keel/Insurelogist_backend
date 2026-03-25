/**
 * Array Mapping Handler
 * Handles nested array iteration for field mappings
 * Supports: GROUPED, FLAT, NESTED_LOOP iteration types
 */

interface ArrayIterationConfig {
  iterationType: 'NESTED_LOOP' | 'FLAT' | 'GROUPED';
  parentArrayPath: string;
  childArrayPath?: string;
  groupingKey?: string;
  preserveParentStructure?: boolean;
  flattenOutput?: boolean;
  aggregationType?: 'NONE' | 'COLLECT' | 'SUM';
}

interface ProcessedArrayResult {
  success: boolean;
  data?: any;
  error?: string;
  iterationType?: string;
  parentCount?: number;
  childCount?: number;
}

export class ArrayMappingHandler {
  /**
   * Main entry point - Process array mapping based on configuration
   * STATIC METHOD - Call as: ArrayMappingHandler.processArrayMapping(data, mapping, context)
   */
  static processArrayMapping(
    data: any,
    fieldMapping: any,
    contextData?: any
  ): ProcessedArrayResult {
    try {
      if (!fieldMapping.isArrayMapping && !fieldMapping.is_array_mapping) {
        return {
          success: false,
          error: 'Not an array mapping',
        };
      }

      // Handle both snake_case and camelCase
      const arrayMetadata = fieldMapping.arrayMetadata || fieldMapping.array_metadata;
      const config: ArrayIterationConfig =
        typeof arrayMetadata === 'string'
          ? JSON.parse(arrayMetadata)
          : arrayMetadata;

      if (!config) {
        return {
          success: false,
          error: 'Missing arrayMetadata configuration',
        };
      }

      // Validate configuration
      const validation = this.validateConfig(config, data);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
        };
      }

      let processedData: any;
      let parentCount = 0;
      let childCount = 0;

      console.log(`[ARRAY MAPPING] Starting ${config.iterationType} iteration`);
      console.log(`[ARRAY MAPPING] Parent path: ${config.parentArrayPath}`);
      if (config.childArrayPath) {
        console.log(`[ARRAY MAPPING] Child path: ${config.childArrayPath}`);
      }

      switch (config.iterationType) {
        case 'GROUPED':
          const groupedResult = this.processGrouped(data, config, contextData);
          processedData = groupedResult.data;
          parentCount = groupedResult.parentCount;
          childCount = groupedResult.childCount;
          break;

        case 'FLAT':
          const flatResult = this.processFlat(data, config, contextData);
          processedData = flatResult.data;
          parentCount = flatResult.parentCount;
          childCount = flatResult.childCount;
          break;

        case 'NESTED_LOOP':
        default:
          const nestedResult = this.processNestedLoop(data, config, contextData);
          processedData = nestedResult.data;
          parentCount = nestedResult.parentCount;
          childCount = nestedResult.childCount;
      }

      console.log(`[ARRAY MAPPING] Processed ${parentCount} parents, ${childCount} total children`);

      return {
        success: true,
        data: processedData,
        iterationType: config.iterationType,
        parentCount,
        childCount,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`[ARRAY MAPPING ERROR] ${errorMsg}`);
      return {
        success: false,
        error: errorMsg,
      };
    }
  }

  /**
   * GROUPED: Keep members separate with nested covers
   * Output: { memberId: { memberData, items: [covers] } }
   *
   * Use case: Insurer APIs that expect member objects with nested covers
   */
  private static processGrouped(
    data: any,
    config: ArrayIterationConfig,
    contextData: any
  ): { data: Record<string, any>; parentCount: number; childCount: number } {
    const parentArray = this.extractArray(data, config.parentArrayPath);
    const groupingKey = config.groupingKey || 'id';
    const result: Record<string, any> = {};
    let totalChildren = 0;

    console.log(`[GROUPED] Grouping by key: ${groupingKey}`);

    for (let pIdx = 0; pIdx < parentArray.length; pIdx++) {
      const parentItem = parentArray[pIdx];
      const key = String(parentItem[groupingKey] ?? `_index_${pIdx}`);

      // Create group with parent data
      result[key] = {
        ...this.deepClone(parentItem),
        _parentIndex: pIdx,
      };

      // Add children if child array path is configured
      if (config.childArrayPath) {
        const childArray = this.extractNestedArray(
          parentItem,
          config.childArrayPath
        );

        if (Array.isArray(childArray) && childArray.length > 0) {
          result[key].items = childArray.map((child, cIdx) => {
            totalChildren++;
            return {
              ...this.deepClone(child),
              _childIndex: cIdx,
            };
          });
          console.log(`[GROUPED] Group "${key}": ${childArray.length} children`);
        } else {
          result[key].items = [];
          console.log(`[GROUPED] Group "${key}": no children`);
        }
      }
    }

    return {
      data: result,
      parentCount: parentArray.length,
      childCount: totalChildren,
    };
  }

  /**
   * FLAT: One row per parent-child combination
   * Output: [{ parentData..., childData..., _parentIndex, _childIndex }]
   *
   * Use case: Reporting, CSV exports, denormalized views
   */
  private static processFlat(
    data: any,
    config: ArrayIterationConfig,
    contextData: any
  ): { data: any[]; parentCount: number; childCount: number } {
    const parentArray = this.extractArray(data, config.parentArrayPath);
    const result: any[] = [];
    let totalChildren = 0;

    console.log(`[FLAT] Flattening to denormalized rows`);

    for (let pIdx = 0; pIdx < parentArray.length; pIdx++) {
      const parentItem = parentArray[pIdx];

      if (!config.childArrayPath) {
        // Single-level array
        result.push({
          ...this.deepClone(parentItem),
          _parentIndex: pIdx,
        });
        totalChildren++;
      } else {
        // Multi-level array - flatten to one row per parent-child combo
        const childArray = this.extractNestedArray(
          parentItem,
          config.childArrayPath
        );

        if (Array.isArray(childArray) && childArray.length > 0) {
          for (let cIdx = 0; cIdx < childArray.length; cIdx++) {
            result.push({
              ...this.deepClone(parentItem),
              ...this.deepClone(childArray[cIdx]),
              _parentIndex: pIdx,
              _childIndex: cIdx,
            });
            totalChildren++;
          }
          console.log(`[FLAT] Parent at index ${pIdx}: ${childArray.length} flattened rows`);
        } else {
          // Parent with no children - still add it
          result.push({
            ...this.deepClone(parentItem),
            _parentIndex: pIdx,
            _childIndex: null,
          });
          totalChildren++;
          console.log(`[FLAT] Parent at index ${pIdx}: no children, added 1 row`);
        }
      }
    }

    return {
      data: result,
      parentCount: parentArray.length,
      childCount: totalChildren,
    };
  }

  /**
   * NESTED_LOOP: Sequential processing, maintains structure
   * Output: [{ parentData..., covers: [children] }]
   *
   * Use case: UI display, validation per member, context-aware processing
   */
  private static processNestedLoop(
    data: any,
    config: ArrayIterationConfig,
    contextData: any
  ): { data: any[]; parentCount: number; childCount: number } {
    const parentArray = this.extractArray(data, config.parentArrayPath);
    const result: any[] = [];
    let totalChildren = 0;

    console.log(`[NESTED_LOOP] Sequential processing with nested structure`);

    for (let pIdx = 0; pIdx < parentArray.length; pIdx++) {
      const parentItem = parentArray[pIdx];
      const resultItem: any = {
        ...this.deepClone(parentItem),
        _parentIndex: pIdx,
      };

      // Add children if configured
      if (config.childArrayPath) {
        const childArray = this.extractNestedArray(
          parentItem,
          config.childArrayPath
        );

        if (Array.isArray(childArray)) {
          resultItem.items = childArray.map((child, cIdx) => {
            totalChildren++;
            return {
              ...this.deepClone(child),
              _childIndex: cIdx,
            };
          });
          console.log(`[NESTED_LOOP] Parent at index ${pIdx}: ${childArray.length} nested items`);
        } else {
          resultItem.items = [];
          console.log(`[NESTED_LOOP] Parent at index ${pIdx}: no nested items`);
        }
      }

      result.push(resultItem);
    }

    return {
      data: result,
      parentCount: parentArray.length,
      childCount: totalChildren,
    };
  }

  // ============================================================================
  // HELPER METHODS (ALL STATIC)
  // ============================================================================

  /**
   * Validate array configuration before processing (STATIC)
   */
  private static validateConfig(
    config: ArrayIterationConfig,
    data: any
  ): { valid: boolean; error?: string } {
    if (!config.iterationType) {
      return { valid: false, error: 'Missing iterationType' };
    }

    if (!config.parentArrayPath) {
      return { valid: false, error: 'Missing parentArrayPath' };
    }

    const parentArray = this.extractArray(data, config.parentArrayPath);
    if (!Array.isArray(parentArray)) {
      return {
        valid: false,
        error: `Parent path "${config.parentArrayPath}" does not resolve to array`,
      };
    }

    if (parentArray.length === 0) {
      console.warn(`[ARRAY MAPPING] Parent array at "${config.parentArrayPath}" is empty`);
    }

    return { valid: true };
  }

  /**
   * Extract array from data by path (STATIC)
   * Handles paths like: "Root.members", "Root.members[0]", "data.items"
   */
private static extractArray(data: any, path: string): any[] {
  // 1. Try exact path
  const direct = this.traverseByPath(data, path);
  if (Array.isArray(direct) && direct.length > 0) return direct;

  // 2. Fallback: strip first segment
  // "quoteRequest.members" → "members"  (health CSV prefixes with quoteRequest.)
  const stripped = path.split('.').slice(1).join('.');
  if (stripped && stripped !== path) {
    const fallback = this.traverseByPath(data, stripped);
    if (Array.isArray(fallback) && fallback.length > 0) return fallback;
  }

  // 3. Try last segment only  "quoteRequest.members" → "members"
  const lastSeg = path.split('.').pop() ?? '';
  if (lastSeg && lastSeg !== stripped) {
    const last = this.traverseByPath(data, lastSeg);
    if (Array.isArray(last) && last.length > 0) return last;
  }

  console.warn(`[ARRAY MAPPING] extractArray: no array found at "${path}"`);
  return [];
}

private static traverseByPath(data: any, path: string): any {
  const segments = path
    .replace(/\[\*\]/g, '')
    .replace(/\[\d+\]/g, '')
    .split('.')
    .filter((s) => s.length > 0);

  let current = data;
  for (const seg of segments) {
    if (current != null && typeof current === 'object') {
      current = current[seg];
    } else {
      return undefined;
    }
  }
  return current;
}

  /**
   * Extract nested array from parent item (STATIC)
   * Example: Extract "covers" from member
   * childPath: "Root.members[*].covers" → "covers"
   */
  private static extractNestedArray(
    parentItem: any,
    childPath: string
  ): any[] {
    try {
      // Remove parent prefix and extract last segment
      // "Root.members[*].covers" → "covers"
      const lastKey = childPath
        .replace(/\[\*\]/g, '')
        .split('.')
        .pop();

      if (!lastKey || !parentItem || typeof parentItem !== 'object') {
        return [];
      }

      const result = parentItem[lastKey];
      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error(`[ARRAY MAPPING] Error extracting nested array from key "${childPath}": ${error}`);
      return [];
    }
  }

  /**
   * Deep clone object to avoid mutations (STATIC)
   */
  private static deepClone(obj: any): any {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.deepClone(item));
    }

    const cloned: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = this.deepClone(obj[key]);
      }
    }
    return cloned;
  }

  /**
   * Get array mapping metadata for logging/debugging (STATIC)
   */
  static getMetadata(
    result: ProcessedArrayResult
  ): Record<string, any> {
    return {
      success: result.success,
      iterationType: result.iterationType,
      parentCount: result.parentCount || 0,
      childCount: result.childCount || 0,
      error: result.error || null,
      processedAt: new Date().toISOString(),
    };
  }
}

export type { ArrayIterationConfig, ProcessedArrayResult };