export enum BusinessType {
  tp = 'tp',
  rollover = 'rollover',
}

export const BusinessTypeProto: Record<string, number> = {
  tp: 0,
  rollover: 1,
};

export const BusinessTypeFromProto: Record<number, string> = {
  0: 'tp',
  1: 'rollover',
};