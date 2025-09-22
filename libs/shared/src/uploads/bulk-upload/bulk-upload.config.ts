import { EntityConfig } from "@app/shared/interfaces/configs-handler.interface";

export const BulkUploadConfig : Record<string, EntityConfig> = {
  'body-styles': {
    table: 'motorBodyStyle',
    requiredFields: ['iplBodyStyleId', 'name', 'iplBodyTypeId'],
    foreignKeys: {
      iplBodyTypeId: { table: 'motorBodyType', field: 'iplBodyTypeId' },
    },
  },
  'body-types': {
    table: 'motorBodyType',
    requiredFields: ['iplBodyTypeId', 'name'],
  },
};
