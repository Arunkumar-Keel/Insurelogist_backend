import { BulkUploadConfig } from '@app/shared/interfaces/configs-handler.interface';

export const BULK_UPLOAD_CONFIG: BulkUploadConfig = {
  'insurer-bank': {
    table: 'motorBodyStyle',
    requiredFields: ['iplInsurerId', 'iplBankId', 'insurerBankId', 'name'],
  },
  'body-types': {
    table: 'motorBodyType',
    requiredFields: ['iplBodyTypeId', 'name'],
  },
};
