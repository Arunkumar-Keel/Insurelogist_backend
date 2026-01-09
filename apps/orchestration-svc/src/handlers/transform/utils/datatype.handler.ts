export function validateDataType(value: any, type: string): boolean {
  if (value === null || value === undefined) return false;

  switch ((type || '').toLowerCase()) {
    case 'string': return typeof value === 'string';
    case 'number':
    case 'integer': return !Number.isNaN(Number(value));
    case 'boolean': return typeof value === 'boolean';
    case 'date': return !Number.isNaN(Date.parse(value));
    case 'array': return Array.isArray(value);
    case 'object': return typeof value === 'object' && !Array.isArray(value);
    default: return true;
  }
  
}

export function isEmpty(value: any): boolean {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
}

