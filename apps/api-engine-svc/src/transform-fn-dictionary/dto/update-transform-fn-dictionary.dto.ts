import { PartialType } from '@nestjs/mapped-types';
import { CreateTransformFnDictionaryDto } from './create-transform-fn-dictionary.dto';

export class UpdateTransformFnDictionaryDto extends PartialType(CreateTransformFnDictionaryDto) {}
