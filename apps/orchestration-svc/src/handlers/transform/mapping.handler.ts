import { getValue, normalizeFieldPath } from "./path-utils";
import { validateDataType } from "./datatype.handler";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

export class MappingHandler {
  constructor(
    private readonly dataTransformer: DataTransformerService,
    private readonly grpcService: DynamicGrpcValidationService
  ) {}

  async applyMappings(internalData: any, mappingRes: any[], fieldDicts: any[]) {
    const output: any = {};

    for (const mappingRecord of mappingRes) {
      const { fieldId, transformFnId } = mappingRecord;
      const fd = fieldDicts.find((f) => f.id === fieldId);
      if (!fd) continue;

      const original = fd.name;
      const normalized = normalizeFieldPath(original, internalData);
      let value = getValue(internalData, normalized);
      let transformedValue = value;

      if (transformFnId) {
        const fnResp: any = await this.grpcService.verify(
          "api_engine",
          "getTransformFnDictionary",
          { id: transformFnId },
          "TransformFnDictionary",
          { returnData: true }
        );

        const code = fnResp?.code;
        const meta = await this.dataTransformer.transform(value, code, {});
        transformedValue = meta;
      }

      if (fd.dataTypeId && !validateDataType(transformedValue, fd.dataTypeId))
        transformedValue = null;

      // Build nested output
      const parts = original.split(".");
      let current = output;
      for (let i = 0; i < parts.length; i++) {
        const key = parts[i];
        if (i === parts.length - 1) current[key] = transformedValue ?? "";
        else {
          if (!current[key]) current[key] = {};
          current = current[key];
        }
      }
    }

    return output;
  }
}
