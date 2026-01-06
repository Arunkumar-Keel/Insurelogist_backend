export interface BindingConfig {
  keyName: string;
  grpcService: string;
  grpcMethod: string;
  dataField: string;
}

export const BINDING_CONFIG: Record<string, BindingConfig> = {
  formTemplate: {
    keyName: "formTemplate",
    grpcService: "api_engine",
    grpcMethod: "getFormTemplate",
    dataField: "formTemplate",
  },
  apiOperation: {
    keyName: "apiOperation",
    grpcService: "api_engine",
    grpcMethod: "getApiOperation",
    dataField: "apiOperation",
  },
  insurerRegistry: {
    keyName: "insurerRegistry",
    grpcService: "api_engine",
    grpcMethod: "getInsurerRegistry",
    dataField: "insurerRegistry",
  },
  environment: {
    keyName: "environment",
    grpcService: "api_engine",
    grpcMethod: "getApiEngineKeyValueStore",
    dataField: "apiEngineKeyValueStore",
  },
};
