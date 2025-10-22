interface QueryOptions {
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
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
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
    deletedField = "deleted",
  } = options;

  const where: any = {};
  where[deletedField] = filters[deletedField] ?? false;

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      where[key] = value;
    }
  });

   const searchableFields = SEARCHABLE_FIELDS[entityName] || [];
  if (searchTerm && searchableFields.length > 0) {
    const normalizedTerm = normalizeText(searchTerm);
    
    where.OR = [
      ...searchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" },
      })),
      ...searchableFields.map((field) => ({
        [field]: { contains: normalizedTerm, mode: "insensitive" },
      }))
    ];
  }
  // Sorting
  const validSortFields = SORTABLE_FIELDS[entityName] || ["createdAt"];
  const actualSortBy = validSortFields.includes(sortBy) ? sortBy : validSortFields[0];
  const orderBy = { [actualSortBy]: sortOrder };

  // Pagination
  const take = limit && limit > 0 ? limit : undefined;
  const skip = page && limit && page > 0 ? (page - 1) * limit : undefined;

  // Dropdown select fields
  const select = dropdown
    ? Object.fromEntries((DROPDOWN_FIELDS[entityName] || []).map((f) => [f, true]))
    : undefined;

  return { where, orderBy, take, skip, select, dropdown };
}

export const DROPDOWN_FIELDS: Record<string, string[]> = {
  country: ["id", "displayName", "iplCountryId"],
  state: ["id", "name", "iplStateId"],
  city: ["id", "name", "iplCityId", "displayName"],
  district: ["id", "name", "iplDistrictId", "displayName"],
  pincode: ["id", "code", "cityId", "stateId", "countryId"],
  coverage: ["id", "name", "iplCoverageId"],
  addon: ["id", "name", "iplAddonId"],
  discount: ["id", "name", "iplDiscountId"],
  financer: ["id", "name", "iplFinancerId"],
  keyValueCategory: ["id", "categoryName", "iplIdFormat",],
  keyValueStore: ["id", "keyName", "iplId"],
  rto: ["id", "displayName", "rtoCode", "iplRtoId"],
  MotorkeyValueCategory: ["id", "categoryName", "iplIdFormat",],
  MotorkeyValueStore: ["id", "keyName", "iplId"],
  insurerState: ["id", "name","code"],
  insurerCountry: ["id", "name", "iplCountryId"],
  insurerDistrict: ["id", "name", "iplDistrictId", "stateId"],
  insurerPincode: ["id", "pinCode", "iplPincodeId"],
  insurercoverage:["id", "name", "iplCoverageId"],
  insurerdiscount: ["id", "name", "iplDiscountId"],

};

export const SORTABLE_FIELDS: Record<string, string[]> = {
  country: ["createdAt", "updatedAt", "name", "code", "displayName"],
  state: ["createdAt", "updatedAt", "name", "code", "displayName"],
  city: ["createdAt", "updatedAt", "name"],
  district: ["createdAt", "updatedAt", "name"],
  pincode: ["createdAt", "updatedAt", "code"],
  coverage: ["createdAt", "updatedAt", "name"],
  addon: ["createdAt", "updatedAt", "name"],
  discount: ["createdAt", "updatedAt", "name"],
  financer: ["createdAt", "updatedAt", "name"],
  keyValueCategory: ["createdAt", "updatedAt", "categoryName"],
  keyValueStore: ["createdAt", "updatedAt", "keyName", "iplId"],
  rto: ["createdAt", "updatedAt", "displayName", "rtoCode", "name"],
  MotorkeyValueCategory: ["createdAt", "updatedAt", "categoryName"],
  MotorkeyValueStore: ["createdAt", "updatedAt", "keyName", "iplId"],
  insurerState: ["createdAt", "updatedAt", "name",],
  insurerCountry: ["createdAt", "updatedAt", "name", "code"],
  insurerDistrict: ["createdAt", "updatedAt", "name"],
  insurerPincode: ["createdAt", "updatedAt", "pinCode"],
  insurercoverage: ["createdAt", "updatedAt", "name"],
  insurerdiscount: ["createdAt", "updatedAt", "name"],



};

export const SEARCHABLE_FIELDS: Record<string, string[]> = {
  country: ["name", "code", "displayName"],
  state: ["name", "code", "displayName"],
  city: ["name", "displayName", "iplCityId"],
  district: ["name",],
  pincode: ["code"],
  coverage: ["name", "description"],
  addon: ["name", "description"],
  discount: ["name", "description"],
  financer: ["name"],
  keyValueCategory: ["categoryName", "description", "iplIdFormat"],
  keyValueStore: ["keyName", "iplId"],
  rto: ["displayName", "name", "rtoCode"],
   MotorkeyValueCategory: ["categoryName", "description", "iplIdFormat"],
  MotorkeyValueStore: ["keyName", "iplId"],
  insurerState: ["name", "code"],
  insurerCountry: ["name", "code", "iplCountryId"],
  insurerDistrict: ["name", "iplDistrictId"],
    insurerPincode: ["pinCode", "iplPincodeId"],
  insurercoverage: ["name"],
  insurerdiscount: ["name"],


};
