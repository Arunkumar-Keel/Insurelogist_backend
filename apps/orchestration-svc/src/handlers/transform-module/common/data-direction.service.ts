import { Injectable } from "@nestjs/common";
import { safeCall, isSafeError } from "./safe-call.util";
import { SafeError } from "../types/transform.types";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class DataDirectionService {
  constructor(
    private readonly grpc: DynamicGrpcValidationService,
  ) {}

  private getApiEngineKeyValueStoreKeyName = (keyName: string) =>
    this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueStoreKeyName",
      { keyName },
      "getApiEngineKeyValueStoreKeyName",
      { returnData: true },
    );

  private getApiEngineKeyValueCategory = (id: string) =>
    this.grpc.verify(
      "api_engine",
      "getApiEngineKeyValueCategory",
      { id },
      "getApiEngineKeyValueCategory",
      { returnData: true },
    );

  async resolveDataDirectionItem(
    dataDirection: "request" | "response",
  ): Promise<any | SafeError> {
    const directionKey =
      dataDirection === "request" ? "Inbound" : "Outbound";

    const keyNameRes = await safeCall<any>(
      () => this.getApiEngineKeyValueStoreKeyName(directionKey),
      "DATADIRECTION",
      directionKey,
    );

    if (isSafeError(keyNameRes)) return keyNameRes;

    const keyName: any = keyNameRes;

    const categoryIds: string[] =
      keyName?.items?.map((i: any) => i.categoryId) || [];

    const categories = await Promise.all(
      categoryIds.map((id) =>
        safeCall<any>(
          () => this.getApiEngineKeyValueCategory(id),
          "CATEGORY",
          id,
        ),
      ),
    );

    const dataDirectionCategory: any = categories.find(
      (c: any) => !isSafeError(c) && c?.code === "DA_DI_007",
    );

    if (!dataDirectionCategory) {
      return {
        stage: "DATADIRECTION",
        fieldPath: "",
        message: "DataDirection category not found",
        value: directionKey,
      };
    }

    const DIRECTION_CODE_MAP = {
      request: "INBOUND",
      response: "OUTBOUND",
    };

    const item = keyName?.items?.find(
      (i: any) =>
        i.categoryId === dataDirectionCategory.id &&
        i.code === DIRECTION_CODE_MAP[dataDirection],
    );

    if (!item) {
      return {
        stage: "DATADIRECTION",
        fieldPath: "",
        message: `DataDirection item not found for ${dataDirection}`,
        value: directionKey,
      };
    }

    return item;
  }
}