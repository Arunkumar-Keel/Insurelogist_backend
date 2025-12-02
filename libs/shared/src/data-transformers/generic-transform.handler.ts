import { Injectable } from '@nestjs/common';
import { BasicTransformService } from './basic.transform.service';
import { TransformHandler } from './interface/transform-handler.interface';
import { TransformStep } from './interface/transform-step.interface';
import { TransformFunctionMap, TransformTypes } from './transform-types';

@Injectable()
export class GenericTransformHandler implements TransformHandler {
  constructor(private readonly basicTransform: BasicTransformService) {}

  transform(value: any, ...steps: TransformStep[]): any {
    let result = value;

    for (const step of steps) {
      const func = (this.basicTransform as any)[step.type];
      const type = TransformFunctionMap[step.type];

      if (typeof func !== 'function') continue;

      switch (type) {
        case TransformTypes.STRING:
          result = func.apply(this.basicTransform, [String(result), ...(step.args || [])]);
          break;
        case TransformTypes.NUMBER:
          result = func.apply(this.basicTransform, [Number(result), ...(step.args || [])]);
          break;
        case TransformTypes.BOOLEAN:
          result = func.apply(this.basicTransform, [Boolean(result), ...(step.args || [])]);
          break;
        default:
          result = func.apply(this.basicTransform, [result, ...(step.args || [])]);
      }
    }

    return result;
  }
}

const steps: TransformStep[] = [
  { type: 'trim' },
  { type: 'toUpperCase' },
];

const handler = new GenericTransformHandler(new BasicTransformService());
const result = handler.transform('   hello world   ', ...steps);

console.log(result); // "HELLO"
