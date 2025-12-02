export const TransformTypes = {
  STRING: 'string',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
};

export const TransformFunctionMap: Record<string, string> = {
  toUpperCase: TransformTypes.STRING,
  trim: TransformTypes.STRING,
  capitalize: TransformTypes.STRING,
  substring: TransformTypes.STRING,
  replace: TransformTypes.STRING,
  removeSpaces: TransformTypes.STRING,
  camelCase: TransformTypes.STRING,
  snakeCase: TransformTypes.STRING,
  kebabCase: TransformTypes.STRING,
  maskString: TransformTypes.STRING,

  toNumber: TransformTypes.NUMBER,
  toFloat: TransformTypes.NUMBER,
  toInt: TransformTypes.NUMBER,
  round: TransformTypes.NUMBER,
  floor: TransformTypes.NUMBER,
  ceil: TransformTypes.NUMBER,
  percentageToDecimal: TransformTypes.NUMBER,
  decimalToPercentage: TransformTypes.NUMBER,

  toBoolean: TransformTypes.BOOLEAN,
  booleanToYesNo: TransformTypes.BOOLEAN,
  yesNoToBoolean: TransformTypes.BOOLEAN,
};
