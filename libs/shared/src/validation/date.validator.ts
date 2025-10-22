import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

export function IsDateStringOrTimestamp(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isDateStringOrTimestamp',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          return (
            value instanceof Date ||
            typeof value === 'string' && !isNaN(Date.parse(value))
          );
        },
      },
    });
  };
}
