import { BulkUploadConfig } from '@app/shared/interfaces/configs-handler.interface';

export const MASTER_BULK_UPLOAD_CONFIG: BulkUploadConfig = {
  'body-styles': {
    table: 'motorBodyStyle',
    requiredFields: ['iplBodyStyleId', 'name', 'iplBodyTypeId'],
    foreignKeys: {
      iplBodyTypeId: { table: 'motorBodyType', field: 'iplBodyTypeId' },
    },
    handler: 'createBodyStyle',
  },
  'body-types': {
    table: 'motorBodyType',
    requiredFields: ['iplBodyTypeId', 'name'],
  },
};
