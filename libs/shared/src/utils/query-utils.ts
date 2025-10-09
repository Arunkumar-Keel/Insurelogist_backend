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

  // Apply filters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      where[key] = value;
    }
  });

  // Apply search term using configured searchable fields
  const searchableFields = SEARCHABLE_FIELDS[entityName] || [];
  if (searchTerm && searchableFields.length > 0) {
    where.OR = searchableFields.map((field) => ({
      [field]: { contains: searchTerm, mode: "insensitive" },
    }));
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
  country: ["id", "name", "code", "displayName", "iplCountryId"],
  state: ["id", "name", "code", "displayName", "iplStateId", "countryId", "iplCountryId"],
  city: ["id", "name", "code", "stateId", "countryId"],
  district: ["id", "name", "code", "stateId", "countryId"],
  pincode: ["id", "code", "cityId", "stateId", "countryId"],
};

export const SORTABLE_FIELDS: Record<string, string[]> = {
  country: ["createdAt", "updatedAt", "name", "code", "displayName"],
  state: ["createdAt", "updatedAt", "name", "code", "displayName"],
  city: ["createdAt", "updatedAt", "name", "code"],
  district: ["createdAt", "updatedAt", "name", "code"],
  pincode: ["createdAt", "updatedAt", "code"],
};

export const SEARCHABLE_FIELDS: Record<string, string[]> = {
  country: ["name", "code", "displayName"],
  state: ["name", "code", "displayName"],
  city: ["name", "code"],
  district: ["name", "code"],
  pincode: ["code"],
};
