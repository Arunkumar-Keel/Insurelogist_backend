export const ResponseMessages = {
  CATEGORY: {
    CREATE_SUCCESS: 'Key Value Category created successfully.',
    UPDATE_SUCCESS: 'Key Value Category updated successfully.',
    DELETE_SUCCESS: 'Category deleted successfully.',
    FETCH_SUCCESS: 'Key Value Category retrieved successfully.',
    NOT_FOUND: 'Key Value Category not found.',
    FETCH_FAILED: 'Failed to fetch Key Value Category.',
    ALREADY_EXISTS: 'Key Value Category already exists.',
    PARENT_NOT_FOUND: 'Parent category not found.',
    SELF_PARENT: 'A category cannot be its own parent.',
    CIRCULAR_RELATION: 'Circular relationship detected. Parent cannot be a descendant of this category.',
  },

  KEY_VALUE: {
    CREATE_SUCCESS: 'Key value store created successfully.',
    UPDATE_SUCCESS: 'Key value store updated successfully.',
    DELETE_SUCCESS: 'Key value store deleted successfully.',
    NOT_FOUND: 'Key Value store not found.',
    FETCH_SUCCESS: 'Key Value store retrieved successfully.',
    ALREADY_EXISTS: 'Key Name already exists.',


  },
  MODEL: {
    CREATE_SUCCESS: 'Model created successfully.',
    UPDATE_SUCCESS: 'Model updated successfully.',
    ALREADY_EXISTS: 'Model already exists for this make.',
    NOT_FOUND: 'Model not found.',
    FETCH_SUCCESS: 'Model retrieved successfully.',
    DELETE_SUCCESS: 'Model deleted successfully.',

  },
  MAKE: {
    NOT_FOUND: 'Make not found.',
    FETCH_SUCCESS: 'Make retrieved successfully.',
    DELETE_SUCCESS: 'Make deleted successfully.',
    ALREADY_EXISTS: 'Make Name already Exist.',

  },
  VARIANT: {
    CREATE_SUCCESS: 'Variant created successfully.',
    UPDATE_SUCCESS: 'Variant updated successfully.',
    ALREADY_EXISTS: 'Variant already exists for this make.',
    NOT_FOUND: 'Variant not found.',
    FETCH_SUCCESS: 'Variant retrieved successfully.',
    DELETE_SUCCESS: 'Variant deleted successfully.',



  },
  FUEL_TYPE: {
    NOT_FOUND: 'Fuel Type not found.',

  },

  BODY_TYPE: {
    CREATE_SUCCESS: 'Body Type created successfully.',
    UPDATE_SUCCESS: 'Body Type updated successfully.',
    ALREADY_EXISTS: 'Body Type already exists.',
    NOT_FOUND: 'Body Type not found.',
    FETCH_SUCCESS: 'Body Type retrieved successfully.',
    DELETE_SUCCESS: 'Body Type deleted successfully.',

  },

  GENERAL_COUNTRY: {
    CREATE_SUCCESS: 'General Country created successfully.',
    UPDATE_SUCCESS: 'General Country updated successfully.',
    DELETE_SUCCESS: 'General Country deleted successfully.',
    NOT_FOUND: 'General Country not found.',
    FETCH_SUCCESS: 'General Country retrieved successfully.',
    ALREADY_EXISTS: 'Country with this name or code already exists.',


  },

  GENERAL_STATE: {
    CREATE_SUCCESS: 'General State created successfully.',
    UPDATE_SUCCESS: 'General State updated successfully.',
    DELETE_SUCCESS: 'General State deleted successfully.',
    NOT_FOUND: 'General State not found.',
    FETCH_SUCCESS: 'General State retrieved successfully.',
    ALREADY_EXISTS: 'State with this name or code already exists.',


  },
  GENERAL_CITY: {
    CREATE_SUCCESS: 'General City created successfully.',
    UPDATE_SUCCESS: 'General City updated successfully.',
    DELETE_SUCCESS: 'General City deleted successfully.',
    NOT_FOUND: 'General City not found.',
    FETCH_SUCCESS: 'General City retrieved successfully.',
    ALREADY_EXISTS: 'City with this name already exists.',


  },
  GENERAL_PINCODE: {
    CREATE_SUCCESS: 'General Pincode created successfully.',
    UPDATE_SUCCESS: 'General Pincode updated successfully.',
    DELETE_SUCCESS: 'General Pincode deleted successfully.',
    NOT_FOUND: 'General Pincode not found.',
    FETCH_SUCCESS: 'GeneralPincode retrieved successfully.',
    ALREADY_EXISTS: 'Pincode with this code already exists.',


  },
  GENERAL_DISTRICT: {
    CREATE_SUCCESS: 'General district created successfully.',
    UPDATE_SUCCESS: 'General district updated successfully.',
    DELETE_SUCCESS: 'General district deleted successfully.',
    NOT_FOUND: 'General district not found.',
    FETCH_SUCCESS: 'General district retrieved successfully.',
    ALREADY_EXISTS: 'District with this name already exists in the selected state',


  },
  GENERAL_COVERAGE: {
    CREATE_SUCCESS: 'General Coverage created successfully.',
    UPDATE_SUCCESS: 'General Coverage updated successfully.',
    DELETE_SUCCESS: 'General Coverage deleted successfully.',
    NOT_FOUND: 'General Coverage not found.',
    FETCH_SUCCESS: 'General Coverage retrieved successfully.',
    ALREADY_EXISTS: 'Coverage with this name already exists.',
    CATEGORY_FOUND: 'CoverageType not found',
    PRODUCT_NOT_FOUND: 'Product not found',
    POLICY_NOTFOUND: 'PolicyType not found',

  },
  GENERAL_ADDON: {
    CREATE_SUCCESS: 'General Addon created successfully.',
    UPDATE_SUCCESS: 'General Addon updated successfully.',
    DELETE_SUCCESS: 'General Addon deleted successfully.',
    NOT_FOUND: 'General Addon not found.',
    FETCH_SUCCESS: 'General Addon retrieved successfully.',
    ALREADY_EXISTS: 'Addon with this name already exists',
    CATEGORY_NOT_FOUND: 'CoverageType not found',
    PRODUCT_NOT_FOUND: 'Product not found',
    POLICY_NOTFOUND: 'PolicyType not found',
  },

  GENERAL_DISCOUNT: {
    CREATE_SUCCESS: 'General Discount created successfully.',
    UPDATE_SUCCESS: 'General Discount updated successfully.',
    DELETE_SUCCESS: 'General Discount deleted successfully.',
    NOT_FOUND: 'General Discount not found.',
    FETCH_SUCCESS: 'General Discount retrieved successfully.',
    ALREADY_EXISTS: 'Discount with this name already exists',
    CATEGORY_NOT_FOUND: 'CoverageType not found',
    PRODUCT_NOT_FOUND: 'Product not found',
    POLICY_NOTFOUND: 'PolicyType not found',
  },
  MOTOR_RTO: {
    CREATE_SUCCESS: 'Motor RTO created successfully.',
    UPDATE_SUCCESS: 'Motor RTO updated successfully.',
    DELETE_SUCCESS: 'Motor RTO deleted successfully.',
    NOT_FOUND: 'Motor RTO not found.',
    FETCH_SUCCESS: 'Motor RTO retrieved successfully.',
    ALREADY_EXISTS: 'RTO with this name already exists in the selected state',
    RTO_NOT_FOUND: 'Referenced RTO Region or Zone not found',

  },
  GENERALFINANCERLISTMASTER: {
    CREATE_SUCCESS: 'General Financer List Master created successfully.',
    UPDATE_SUCCESS: 'General Financer List Master updated successfully.',
    DELETE_SUCCESS: 'General Financer List Master deleted successfully.',
    NOT_FOUND: 'General Financer List Master not found.',
    FETCH_SUCCESS: 'General Financer List Master retrieved successfully.',
    ALREADY_EXISTS: 'General Financer List Master with this name already exists',

  },
  GENERALBANK: {
    CREATE_SUCCESS: 'General Bank created successfully.',
    UPDATE_SUCCESS: 'General Bank updated successfully.',
    DELETE_SUCCESS: 'General Bank deleted successfully.',
    NOT_FOUND: 'General Bank not found.',
    FETCH_SUCCESS: 'General Bank retrieved successfully.',
    ALREADY_EXISTS: 'General Bank with this name already exists',

  },
  INSURER_ADDON: {
    CREATE_SUCCESS: 'Insurer Addon created successfully.',
    UPDATE_SUCCESS: 'Insurer Addon updated successfully.',
    DELETE_SUCCESS: 'Insurer Addon deleted successfully.',
    NOT_FOUND: 'Insurer Addon not found.',
    FETCH_SUCCESS: 'Insurer Addon retrieved successfully.',
    ALREADY_EXISTS: 'Addon with this name already exists',
    CATEGORY_NOT_FOUND: 'CoverageType not found',
    PRODUCT_NOT_FOUND: 'Product not found',
    POLICY_NOTFOUND: 'PolicyType not found',
  },
  FIELD_DICTIONARY: {
    CREATE_SUCCESS: 'Field Dictionary created successfully.',
    UPDATE_SUCCESS: 'Field Dictionary updated successfully.',
    DELETE_SUCCESS: 'Field Dictionary deleted successfully.',
    FETCH_SUCCESS: 'Field Dictionary retrieved successfully.',
    NOT_FOUND: 'Field Dictionary not found.',
    ALREADY_EXISTS: 'Field Dictionary with this name already exists.',
    CATEGORY_NOT_FOUND: 'Field Category not found.',
    PRODUCT_NOT_FOUND: 'Product not found.',
    DATA_TYPE_NOT_FOUND: 'Data type not found.',
    WIDGET_TYPE_NOT_FOUND: 'Widget type not found.',
    VALIDATION_FAILED: 'Invalid data or constraints provided for Field Dictionary.',

  },
  FIELD_MAPPING: {
    CREATED_SUCCESS: "Field mapping created successfully.",
    FETCH_SUCCESS: "Field mapping retrieved successfully.",
    UPDATED_SUCCESS: "Field mapping updated successfully.",
    DELETED_SUCCESS: "Field mapping deleted successfully.",
    NOT_FOUND: "Field mapping not found.",
    ALREADY_EXISTS: "Field mapping already exists for the given combination.",
    FETCH_ALL_SUCCESS: "Field mappings fetched successfully.",
    VALIDATION_FAILED: "Field mapping validation failed.",
    INTERNAL_ERROR: "An unexpected error occurred while processing field mapping.",
    DUPLICATE_ENTRY: 'Field mapping already exists with the same configuration.',
    FIELD_NOT_FOUND: 'Referenced Field Dictionary not found.',
    REGISTRY_NOT_FOUND: 'Referenced Insurer Registry not found.',
    API_CATEGORY_NOT_FOUND: 'Referenced API Category not found.',
    TRANSFORM_FN_NOT_FOUND: 'Referenced Transform Function not found.',
  },
  SCHEMA: {
    CREATE_SUCCESS: 'Schema created successfully.',
    UPDATE_SUCCESS: 'Schema updated successfully.',
    DELETE_SUCCESS: 'Schema deleted successfully.',
    FETCH_SUCCESS: 'Schema retrieved successfully.',
    FETCH_ALL_SUCCESS: 'All schemas retrieved successfully.',
    NOT_FOUND: 'Schema not found.',
    DEPENDENT_FOUND: 'Dependent schema not found',
    DEPENDENT_TYPE_FOUND: 'Dependent Type Id not found',
    ALREADY_EXISTS: 'Schema with this name and version already exists.',
    INVALID_TYPE: 'Invalid schema type provided. Allowed values are request, response, or notification.',
    INVALID_COMPATIBILITY: 'Invalid compatibility mode provided. Allowed values are backward, forward, full, or none.',
    VERSION_CONFLICT: 'A schema with this version already exists for the selected line of business.',
    EFFECTIVE_DATE_INVALID: 'Effective date range is invalid. The "effectiveTo" date must be after "effectiveFrom".',
    CONSTRAINTS_INVALID: 'Schema constraints are invalid or improperly formatted.',
    LOB_NOT_FOUND: 'Line of Business (LOB) not found.',
    API_CATEGORY_NOT_FOUND: 'API Category not found.',
    VALIDATION_FAILED: 'Schema validation failed due to invalid or missing fields.',
    OPERATION_FAILED: 'Schema operation failed due to internal error.',
  },
  SCHEMA_OVERLAY: {
    CREATE_SUCCESS: 'Schema Overlay created successfully.',
    UPDATE_SUCCESS: 'Schema Overlay updated successfully.',
    DELETE_SUCCESS: 'Schema Overlay deleted successfully.',
    FETCH_SUCCESS: 'Schema Overlay retrieved successfully.',
    FETCH_ALL_SUCCESS: 'All Schema Overlays retrieved successfully.',
    NOT_FOUND: 'Schema Overlay not found.',
    ALREADY_EXISTS: 'Schema Overlay already exists for this schema, registry, and version.',
    BASE_SCHEMA_NOT_FOUND: 'Base Schema not found.',
    REGISTRY_NOT_FOUND: 'Insurer Registry not found.',
    OVERLAY_NOT_FOUND: 'Overlay not found.',
    INVALID_DATE_RANGE: 'Invalid effective date range. "effectiveTo" must be after "effectiveFrom".',
    VALIDATION_FAILED: 'Schema Overlay validation failed due to invalid or missing fields.',
    OPERATION_FAILED: 'Schema Overlay operation failed due to internal error.',
  },

  SCHEMA_DEPENDENCY: {
    CREATE_SUCCESS: 'Schema Dependency created successfully.',
    UPDATE_SUCCESS: 'Schema Dependency updated successfully.',
    DELETE_SUCCESS: 'Schema Dependency deleted successfully.',
    FETCH_SUCCESS: 'Schema Dependency retrieved successfully.',
    FETCH_ALL_SUCCESS: 'All Schema Dependency retrieved successfully.',
    NOT_FOUND: 'Schema Dependency not found.',
    ALREADY_EXISTS: 'Schema Dependency already exists for this schema',
  },
  SCHEMA_BINDING: {
    NOT_FOUND: 'SchemaBinding not found for the given id',
    DUPLICATE: 'A SchemaBinding with these details already exists',
    KV_INVALID: 'Invalid apiEngineKeyValueStoreId provided',
    NO_IDS: 'No valid IDs provided for deletion',
    CREATE_SUCCESS: 'SchemaBinding created successfully.',
    UPDATE_SUCCESS: 'SchemaBinding updated successfully.',
    DELETE_SUCCESS: 'SchemaBinding deleted successfully.',
    FETCH_SUCCESS: 'SchemaBinding retrieved successfully.',
    FETCH_ALL_SUCCESS: 'All SchemaBindings retrieved successfully.',
    BINDING_CONTEXT_NOT_FOUND:'BindingContextId not found',
    BINDING_TARGET_TYPE_NOT_FOUND: 'BindingTargetTypeId not found',
    ENVIRONMENT_NOT_FOUND: 'EnvironmentId not found'

  },
  API_REGISTRY: {
    CREATE_SUCCESS: 'API Registry created successfully.',
    UPDATE_SUCCESS: 'API Registry updated successfully.',
    DELETE_SUCCESS: 'API Registry deleted successfully.',
    FETCH_SUCCESS: 'API Registry retrieved successfully.',
    FETCH_ALL_SUCCESS: 'All API Registries retrieved successfully.',
    NOT_FOUND: 'API Registry not found.',
    ALREADY_EXISTS: 'API Registry already exists for the given insurer and code.',
    INSURER_NOT_FOUND: 'Referenced insurer not found for the provided iRegistryId.',
    CREATE_FAILED: 'Failed to create API Registry.',
    PRODUCT_NOT_FOUND: 'Referenced product not found for the provided gProductId.',
    PRODUCT_VERIFY_FAILED: 'Failed to verify product from master service.',
  },
  API_ENDPOINT: {
    CREATE_SUCCESS: 'API Endpoint created successfully.',
    UPDATE_SUCCESS: 'API Endpoint updated successfully.',
    DELETE_SUCCESS: 'API Endpoint deleted successfully.',
    FETCH_SUCCESS: 'API Endpoint retrieved successfully.',
    NOT_FOUND: 'API Endpoint not found.',
    ALREADY_EXISTS: 'API Endpoint already exists for this registry, environment, and protocol',
    PROTOCOL_NOT_FOUND: 'Protocol not found in API KeyValue Store.',
    ENVIRONMENT_NOT_FOUND: 'Environment not found in API KeyValue Store.',
    AUTH_TYPE_NOT_FOUND: 'Auth Type not found in API KeyValue Store.',
    DATA_DIRECTION_NOT_FOUND:'Data Direction not found in API KeyValue Store.' 
  },

  API_OPERATION: {
    CREATE_SUCCESS: 'API Operation created successfully.',
    UPDATE_SUCCESS: 'API Operation updated successfully.',
    DELETE_SUCCESS: 'API Operation deleted successfully.',
    FETCH_SUCCESS: 'API Operation retrieved successfully.',
    LIST_SUCCESS: 'API Operations fetched successfully.',
    NOT_FOUND: 'API Operation not found.',
    ALREADY_EXISTS: 'API Operation already exists with the same name and registry.',
    GRAPHQL_TYPE_NOT_FOUND:'GraphqlOperationTypeId not found in API KeyValue Store.',
    HTTP_METHOD_NOT_FOUND:'HttpMethodId not found in API KeyValue Store.'
  },
  WORKFLOW_BINDING: {
    CREATE_SUCCESS: 'Workflow Binding created successfully.',
    UPDATE_SUCCESS: 'Workflow Binding updated successfully.',
    DELETE_SUCCESS: 'Workflow Binding deleted successfully.',
    FETCH_SUCCESS: 'Workflow Binding retrieved successfully.',
    FETCH_ALL_SUCCESS: 'All Workflow Bindings retrieved successfully.',
    NOT_FOUND: 'Workflow Binding not found.',
    ALREADY_EXISTS: 'Workflow Binding already exists for the given configuration.',
    INVALID_CONFIG: 'Invalid binding configuration provided.',
    NO_IDS: 'No valid Workflow Binding IDs provided for deletion.',
    WORKFLOW_STEP_NOT_FOUND: 'Workflow Step not found.',
    BINDING_TARGET_NOT_FOUND: 'Binding target not found for the provided bindingId.',
    BINDING_TYPE_NOT_FOUND: "Binding type not found",
    ENVIRONMENT_NOT_FOUND: "Environment not found",
    BINDING_ID_NOT_FOUND: "Binding ID not found",

  },
  WORKFLOW_STEP_FIELD_MAPPING: {
    CREATE_SUCCESS: 'Workflow Step Field Mapping created successfully.',
    UPDATE_SUCCESS: 'Workflow Step Field Mapping updated successfully.',
    DELETE_SUCCESS: 'Workflow Step Field Mapping deleted successfully.',

    FETCH_SUCCESS: 'Workflow Step Field Mapping retrieved successfully.',
    FETCH_ALL_SUCCESS: 'All Workflow Step Field Mappings retrieved successfully.',

    NOT_FOUND: 'Workflow Step Field Mapping not found.',
    ALREADY_EXISTS: 'Workflow Step Field Mapping already exists for the given workflow step, field, and direction.',

    WORKFLOW_STEP_NOT_FOUND: 'Workflow Step not found.',
    FIELD_NOT_FOUND: 'Field Dictionary entry not found.',

    INVALID_DIRECTION: 'Invalid direction provided. Allowed values are "INBOUND" or "OUTBOUND".',
    INVALID_CONFIG: 'Invalid mapping configuration provided.',

    INTERNAL_ERROR: 'An unexpected error occurred while processing Workflow Step Field Mapping.',
    NO_IDS: 'No valid Workflow Step Field Mapping IDs provided for deletion.',
  },
LEAD: {
    CREATE_SUCCESS: 'Thank you for contacting us. Our representative will reach out to you shortly..',
    UPDATE_SUCCESS: 'Lead updated successfully.',
    DELETE_SUCCESS: 'Lead deleted successfully.',
    NOT_FOUND: 'Lead not found.',
    FETCH_SUCCESS: 'Lead retrieved successfully.',
    TELECALLERS_FETCH_SUCCESS: 'Telecallers retrieved successfully.',
    ALREADY_EXISTS: 'Key Name already exists.',


  },
  GENERIC: {
    OPERATION_SUCCESS: 'Operation successful.',
    OPERATION_FAILED: 'Operation failed.',
    INVALID_REQUEST: 'Invalid request.',
    UNAUTHORIZED: 'Unauthorized access.',
  },
  WORKFLOWORCHESTRATOR : {
    CREATESUCCESS : 'work orchestration completed successfully'
  },
   STATUS : {
    FETCH_SUCCESS: 'Status retrieved successfully.',
  },
   TRANSFORM : {
    FETCH_SUCCESS: 'TransformFn Dictionary retrieved successfully.',
  },
  CURRENTSTEP : {
    FETCH_SUCCESS: 'Current Step retrieved successfully.',
    WORKFLOW_PAUSE:"Workflow pause retreived successfully",
    WORKFLOW_RESUME:"Workflow resume retreived successfully",
    WORKFLOW_CANCEL:"Workflow cancel retreived successfully",
    WORKFLOW_COMPLETE:"Workflow complete retreived successfully"



  },

  BANK:{
    NOT_FOUND:"Bank not found",
    ALREADY_EXIST:"Branch with name and code already exists for this bank.",
    BRANCH:"Branch not found",
  BRANCH_CONTACT_ALREADY_EXIST: "Contact with the same type already exists for this branch",

  },

  WORKFLOW_RESULT:{
    FETCH_SUCCESS: 'Workflow result retrieved successfully.',
  },
  RTO:{
        CREATESUCCESS : 'RTO Created Successfully',
        ALREADY_EXISTS:'RTO Registration No already Exist'
  },

  Page:{
        ALREADY_EXISTS: 'page already exists.',

  }

};
