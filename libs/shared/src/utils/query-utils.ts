//  Utility to normalize text for case-insensitive search
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

//  Main query builder utility
export interface QueryOptions {
  entityName: string;
  filters?: Record<string, any>;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
  dropdown?: boolean;
  deletedField?: string;
}

export function buildQueryOptions(options: QueryOptions) {
  const {
    entityName,
    filters = {},
    searchTerm,
    sortBy = "createdAt",
    sortOrder = "desc",
    page,
    limit,
    dropdown = false,
    deletedField = "isDeleted",
  } = options;

  //  Convert entity name to lowercase for consistent lookups
  const entityKey = entityName.toLowerCase();

  const where: any = {};

  //  Deleted field handling
  if (deletedField && filters.hasOwnProperty(deletedField)) {
    where[deletedField] = filters[deletedField];
  } else if (deletedField) {
    where[deletedField] = false;
  }

  //  Apply other filters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      where[key] = value;
    }
  });

  //  Searchable fields
  const searchableFields = SEARCHABLE_FIELDS[entityKey] || [];
  if (searchTerm && searchableFields.length > 0) {
    const normalizedTerm = normalizeText(searchTerm);

    where.OR = [
      ...searchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" },
      })),
      ...searchableFields.map((field) => ({
        [field]: { contains: normalizedTerm, mode: "insensitive" },
      })),
    ];
  }




  //  Sorting
  const validSortFields = SORTABLE_FIELDS[entityKey] || ["createdAt"];
  const actualSortBy = validSortFields.includes(sortBy) ? sortBy : validSortFields[0];
  const orderBy = { [actualSortBy]: sortOrder };

  //  Pagination
  const take = limit && limit > 0 ? limit : undefined;
  const skip = page && limit && page > 0 ? (page - 1) * limit : undefined;

  //  Dropdown select fields
  const select = dropdown
    ? Object.fromEntries((DROPDOWN_FIELDS[entityKey] || []).map((f) => [f, true]))
    : undefined;

  return { where, orderBy, take, skip, select, dropdown };
}

//  Dropdown fields configuration
export const DROPDOWN_FIELDS: Record<string, string[]> = {
  country: ["id", "displayName",],
  state: ["id", "name", "displayName"],
  city: ["id", "name", "displayName"],
  district: ["id", "name", "displayName"],
  pincode: ["id", "pincode", "cityId"],
  coverage: ["id", "name",],
  addon: ["id", "name",],
  discount: ["id", "name"],
  financer: ["id", "name",],
  keyvaluecategory: ["id", "categoryName"],
  keyvaluestore: ["id", "keyName",],
  rto: ["id", "displayName", "rtoCode",],
  motorkeyvaluecategory: ["id", "categoryName",],
  motorkeyvaluestore: ["id", "keyName", "parentKeyId"],
  insurerstate: ["id", "name", "code"],
  insurercountry: ["id", "name", "gInsurerId", "gCountryId"],
  insurerdistrict: ["id", "name", "code","gInsurerId","gDistrictId","gInsurerId" ],
  insurerpincode: ["id", "pinCode",],
  insurercoverage: ["id", "name",],
  insurerdiscount: ["id", "name","gInsurerId","gDiscountId"],
  motormake: ["id", "name"],
  motorModel: ["id", "name"],
  motorbodytype: ["id", "name"],
  generalbank: ["id", "name"],
  motorbodystyle: ["id", "name"],
  motorvariant: ["id", "name"],
  generalbankbranch: ["id", "name"],
  insurerAddon: ["id", "name", "gInsurerId","gAddonId"],
  generalinsurer: ["id", "companyName"],
  fielddictionary: ["id", "name", "label"],
  fieldmapping: ["id", "fieldId", "iRegistryId", "apiCategoryId",],
  generalkeyvaluecategory: ["id", "categoryName", "code"],
  generalkeyvaluestore: ["id", "keyName", "parentKeyId"],
  schema: ["id", "name","gProductId","gSubProductId","apiCategoryId",],
  insurerkeyvaluecategory: ["id", "categoryName",],
  insurerkeyvaluestore: ["id", "keyName", "code", "parentKeyId"],
  schemabinding: ["id", "schemaId", "bindingTargetType", "bindingContext"],
  apiregistry: ["id", "name", "code"],
  apiendpoint: ["id", "endpointUrl", "environment", "protocol", "authType"],
  apioperation: ["id", "operationCode", "httpMethod", "protocol", "version", "apiRegistryId", "apiEndpointId", "apiCategoryId"],
  schemadependency: ["id", "schemaId", "dependsOnSchemaId", "dependencyType"],
  apienginekeyvaluestore: ["id", "keyName", "code", "parentKeyId"],
  workflowbinding: ["id", "workflowStepId", "bindingTypeId"],
  workflowstepfieldmapping: ["id", "workflowStepId", "fieldId", "externalField"],
  lead: [
    'id',
    'firstName',
    'lastName',
    'pospId',
    'statusId',
    'sourceTypeId',
  ],
  workflowdictionary: ['id', 'name', 'code'],
  workflowstep: [
    'id',
    'stepName',
    'stepCode',
    'stepOrder',


  ],
  workflowstepdependency: [
    'id',
    'stepId',
    'dependsOnStepId',
    'dependencyTypeId',
  ],
  transformfndictionary: ['id', 'name', 'code'],
  schemaoverlay: ['id', 'baseSchemaId', 'overlayName', 'overlaySchema'],
  orchestkeyvaluestore:["id", "keyName", "code", "parentKeyId"],
};

//  Sortable fields configuration
export const SORTABLE_FIELDS: Record<string, string[]> = {
  country: ["createdAt", "updatedAt", "name", "code", "displayName"],
  state: ["createdAt", "updatedAt", "name", "code", "displayName"],
  city: ["createdAt", "updatedAt", "name"],
  district: ["createdAt", "updatedAt", "name"],
  pincode: ["createdAt", "updatedAt", "pincode"],
  coverage: ["createdAt", "updatedAt", "name"],
  addon: ["createdAt", "updatedAt", "name"],
  discount: ["createdAt", "updatedAt", "name"],
  financer: ["createdAt", "updatedAt", "name"],
  keyvaluecategory: ["createdAt", "updatedAt", "categoryName"],
  keyvaluestore: ["createdAt", "updatedAt", "keyName",],
  rto: ["createdAt", "updatedAt", "displayName", "rtoCode", "name"],
  motorkeyvaluecategory: ["createdAt", "updatedAt", "categoryName"],
  motorkeyvaluestore: ["createdAt", "updatedAt", "keyName",],
  insurerstate: ["createdAt", "updatedAt", "name"],
  insurercountry: ["createdAt", "updatedAt", "name", "code"],
  insurerdistrict: ["createdAt", "updatedAt", "name"],
  insurerpincode: ["createdAt", "updatedAt", "pinCode"],
  insurercoverage: ["createdAt", "updatedAt", "name"],
  insurerdiscount: ["createdAt", "updatedAt", "name"],
  motormake: ["createdAt", "updatedAt", "name"],
  motorModel: ["createdAt", "updatedAt", "name"],
  motorbodytype: ["createdAt", "updatedAt", "name"],
  generalbank: ["createdAt", "updatedAt", "name"],
  motorbodystyle: ["createdAt", "updatedAt", "name"],
  motorvariant: ["createdAt", "updatedAt", "name"],
  generalbankbranch: ["createdAt", "updatedAt", "name"],
  insurerAddon: ["createdAt", "updatedAt", "name"],
  generalinsurer: ["createdAt", "updatedAt", "companyName"],
  fielddictionary: ["createdAt", "updatedAt", "label"],
  fieldmapping: ["createdAt", "updatedAt"],
  generalkeyvaluecategory: ["createdAt", "updatedAt", "categoryName"],
  generalkeyvaluestore: ["createdAt", "updatedAt", "keyName",],
  schema: ["createdAt", "updatedAt", "name"],
  insurerkeyvaluecategory: ["createdAt", "updatedAt", "categoryName"],
  insurerkeyvaluestore: ["createdAt", "updatedAt", "keyName",],
  schemabinding: ["createdAt", "updatedAt", "schemaId", "bindingTargetType", "bindingContext"],
  apiregistry: ["createdAt", "updatedAt", "name", "code"],
  apiendpoint: ["createdAt", "updatedAt", "endpointUrl",],
  apioperation: ["createdAt", "updatedAt", "operationCode", "version"],
  schemadependency: ["createdAt", "updatedAt", "schemaId", "dependsOnSchemaId", "dependencyType", "versionConstraint", "isRequired", "isActive"],
  workflowstepfieldmapping: ["createdAt", "updatedAt", "workflowStepId", "fieldId", "externalField"],
  lead: [
    'createdAt',
    'updatedAt',
    'firstName',
    'lastName',
    'pospId',
  ],
  workflowdictionary: ['createdAt',
    'updatedAt',
    'name',
    'code',
    'version',
    'isActive'],
  workflowstep: [
    'createdAt',
    'updatedAt',
    'stepName',
    'stepCode',
    'stepOrder',
    'isActive',
  ],
  workflowstepdependency: [
    'createdAt',
    'updatedAt',
    'stepId',
    'dependsOnStepId',
    'dependencyTypeId',
    'isActive',
  ],
  transformfndictionary: ['createdAt',
    'updatedAt',
    'name',
    'code',
    'isActive',],
  schemaoverlay: ['createdAt',
    'updatedAt',
    'overlayName',
    'apiVersion',
    'isActive',],
  orchestkeyvaluestore: ["createdAt", "updatedAt", "keyName",],

};

// Searchable fields configuration
export const SEARCHABLE_FIELDS: Record<string, string[]> = {
  country: ["name", "code", "displayName"],
  state: ["name", "code", "displayName"],
  city: ["name", "displayName"],
  district: ["name"],
  pincode: ["pincode"],
  coverage: ["name", "description"],
  addon: ["name", "description"],
  discount: ["name", "description"],
  financer: ["name"],
  keyvaluecategory: ["categoryName", "description"],
  keyvaluestore: ["keyName",],
  rto: ["displayName", "name", "rtoCode"],
  motorkeyvaluecategory: ["categoryName", "description"],
  motorkeyvaluestore: ["keyName",],
  insurerstate: ["name", "code"],
  insurercountry: ["name", "code",],
  insurerdistrict: ["name",],
  insurerpincode: ["pinCode",],
  insurercoverage: ["name"],
  insurerdiscount: ["name"],
  motormake: ["name"],
  motorModel: ["name"],
  motorbodytype: ["name"],
  generalbank: ["name"],
  motorbodystyle: ["name"],
  motorvariant: ["name"],
  generalbankbranch: ["name"],
  insurerAddon: ["name", "code"],
  generalinsurer: ["companyName"],
  fielddictionary: ["name", "label"],
  fieldmapping: ["fieldId", "iRegistryId", "apiCategoryId"],
  generalkeyvaluecategory: ["categoryName", "description"],
  generalkeyvaluestore: ["keyName",],
  schema: ["name"],
  insurerkeyvaluecategory: ["categoryName", "description"],
  insurerkeyvaluestore: ["keyName", "code"],
  schemabinding: ["versionPinned"],
  apiregistry: ["name", "code", "description"],
  apiendpoint: ["endpointUrl", "wsdlUrl", "graphqlSchemaLocation", "openapiSpecUrl"],
  apioperation: ["operationCode", "version", "pathTemplate", "soapAction"],
  schemadependency: ["schemaId", "dependsOnSchemaId", "dependencyType", "versionConstraint"],
  workflowstepfieldmapping: ["externalField", "direction"],
  lead: [
    'firstName',
    'lastName',
    'remarks'
  ],
  workflowdictionary: ['name',
    'code',
    'version'],
  workflowstep: [
    'stepName',
    'stepCode',
    'schemaId',
  ],
  workflowstepdependency: [
    'stepId',
    'dependsOnStepId',
    'conditionExpression',
    'description',
  ],
  transformfndictionary: ['name', 'code', 'description'],
  schemaoverlay: [
    'overlayName',
    'apiVersion',
  ],
  orchestkeyvaluestore: ["keyName",],

};
