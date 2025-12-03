import { TransformStep } from "./transform-step.interface";

export interface TransformHandler {
  transform(value: any, ...steps: TransformStep[]): any;
}
