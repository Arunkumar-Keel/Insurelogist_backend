import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('transform-fn-dictionary')
export class TransformFnDictionaryController {
  constructor(private readonly transformFnDictionaryService: TransformFnDictionaryService) {}

   @GrpcMethod('ApiEngineService', 'GetTransformFnDictionary')
     async getTransformFnDictionary(payload: { id: string}) {
       const { id } = payload;
       const mapping = await this.transformFnDictionaryService.getTransformFnDictionary(id);
       return mapping
       };
}
