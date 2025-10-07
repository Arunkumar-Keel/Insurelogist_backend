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
  'motor-key-value-store': {
    table: 'motorKeyValueStore',
    requiredFields: ['categoryId', 'keyName'],
    foreignKeys: {
      categoryId: { table: 'motorKeyValueCategory', field: 'id' },
    },
    handler: 'createMotorKeyValue', 
  },
   'general_country': {
    table: 'generalCountry',
    requiredFields: [ 'name','code'],
    uniqueFields: ['name', 'code'],
    handler: 'createGeneralCountry',
   },
    'general_state': {
    table: 'generalState',
    requiredFields: ['name', 'code'],
    foreignKeys: {
      iplCountryId: { table: 'generalCountry', field: 'iplCountryId' },
    },
    handler: 'createGeneralState',
  },

  'general_district': {
    table: 'generalDistrict',
    requiredFields: ['name', 'iplStateId'],
    uniqueFields: ['stateId', 'name'],
    foreignKeys: {
      iplStateId: { table: 'generalState', field: 'iplStateId' },
    },
    handler: 'createGeneralDistrict',
  },

  'general_city': {
    table: 'generalCity',
    requiredFields: ['name', 'iplDistrictId'],
    uniqueFields: ['name'],
    foreignKeys: {
      iplDistrictId: { table: 'generalDistrict', field: 'iplDistrictId' },
    },
    handler: 'createGeneralCity',
  },

  'general_pincode': {
    table: 'generalPinCode',
    requiredFields: [
      'code',
      'iplCityId',
      'iplDistrictId',
      'iplStateId',
      'iplCountryId',
    ],
    uniqueFields: ['code', 'cityId'],
    foreignKeys: {
      iplCityId: { table: 'generalCity', field: 'iplCityId' },
      iplDistrictId: { table: 'generalDistrict', field: 'iplDistrictId' },
      iplStateId: { table: 'generalState', field: 'iplStateId' },
      iplCountryId: { table: 'generalCountry', field: 'iplCountryId' },
    },
    handler: 'createGeneralPinCode',
  },

  'general_financer_list': {
  table: 'generalFinancerList',
  requiredFields: ['name'],
  handler:'createGeneralfinancerList'
  },

  'general_addon': {
  table: 'generalAddon',
  requiredFields: ['name', 'productId', 'policyTypeId'],
  foreignKeys: {
    productId: { table: 'generalKeyValueStore', field: 'id' },
    policyTypeId: { table: 'generalKeyValueStore', field: 'id' },
  },
  handler: 'createGeneralAddonWithMapping',
},
'general_discount': {
  table: 'generalDiscount',
  requiredFields: ['name', 'productId', 'policyTypeId'],
  foreignKeys: {
    productId: { table: 'generalKeyValueStore', field: 'id' },
    policyTypeId: { table: 'generalKeyValueStore', field: 'id' },
  },
  handler: 'createGeneralDiscountWithMapping',
},

'motor_rto': {
  table: 'motorRto',
  requiredFields: ['name', 'rtoCode', 'iplCityId', 'iplDistrictId', 'iplStateId', 'iplRtoRegionId', 'iplRtoZoneId'],
  foreignKeys: {
    iplCityId: { table: 'generalCity', field: 'iplCityId' },
    iplDistrictId: { table: 'generalDistrict', field: 'iplDistrictId' },
    iplStateId: { table: 'generalState', field: 'iplStateId' },
   
  },
  handler: 'createMotorRto',
},
'general-key-value-store': {
  table: 'generalKeyValueStore',
  requiredFields: ['categoryId', 'keyName'],
  foreignKeys: {
    categoryId: { table: 'generalKeyValueCategory', field: 'id' },
  },
  handler: 'createGeneralKeyValue',
},
 'general-coverage': {
    table: 'generalCoverage',
    requiredFields: ['name', 'iplCoverageTypeId', 'iplPolicyTypeId'],
    foreignKeys: {
      iplCoverageTypeId: { table: 'generalKeyValueStore', field: 'iplCoverageTypeId' },
      iplPolicyTypeId: { table: 'generalKeyValueStore', field: 'iplPolicyTypeId' },
    },
    handler: 'createGeneralCoverageWithMapping',
  },


};
