import { BulkUploadConfig } from '@app/shared/interfaces/configs-handler.interface';

export const MASTER_BULK_UPLOAD_CONFIG: BulkUploadConfig = {
  'body-styles': {
    table: 'motorBodyStyle',
    requiredFields: [ 'name'],
    handler: 'createBodyStyle',
  },
  'body-types': {
    table: 'motorBodyType',
    requiredFields: ['name'],
    handler : 'createBodyType'
  },
  'motor-key-value-store': {
    table: 'motorKeyValueStore',
    requiredFields: ['categoryId', 'keyName'],
    foreignKeys: {
      categoryId: { table: 'motorKeyValueCategory', field: 'id' },
    },
    handler: 'createMotorKeyValue', 
  },
   'general-country': {
    table: 'generalCountry',
    requiredFields: [ 'name','code'],
    uniqueFields: ['name', 'code'],
    handler: 'createGeneralCountry',
   },
    'general-state': {
    table: 'generalState',
    requiredFields: ['name', 'code'],
    foreignKeys: {
      countryId: { table: 'generalCountry', field: 'id' },
    },
    handler: 'createGeneralState',
  },

  'general-district': {
    table: 'generalDistrict',
    requiredFields: ['name'],
    uniqueFields: ['stateId', 'name'],
     foreignKeys: {
      stateId: { table: 'generalState', field: 'id' },
    },
    handler: 'createGeneralDistrict',
  },

  'general-city': {
    table: 'generalCity',
    requiredFields: ['name'],
    uniqueFields: ['name'],
     foreignKeys: {
      districtId: { table: 'generalDistrict', field: 'id' },
    },
    handler: 'createGeneralCity',
  },

  'general-pincode': {
    table: 'generalPincode',
    requiredFields: [
      'pincode',
    ],
    uniqueFields: ['pincode', 'cityId'],
    foreignKeys: {
      cityId: { table: 'generalCity', field: 'id' },
      
    },
    handler: 'createGeneralPinCode',
  },

  'general-financer-list': {
  table: 'generalFinancerList',
  requiredFields: ['name'],
  handler:'createGeneralfinancerList'
  },

  'general-addon': {
  table: 'generalAddon',
  requiredFields: ['name', 'productId', 'policyTypeId'],
  foreignKeys: {
    productId: { table: 'generalKeyValueStore', field: 'id' },
    policyTypeId: { table: 'generalKeyValueStore', field: 'id' },
  },
  handler: 'createGeneralAddonWithMapping',
},
'general-discount': {
  table: 'generalDiscount',
  requiredFields: ['name', 'productId', 'policyTypeId'],
  foreignKeys: {
    productId: { table: 'generalKeyValueStore', field: 'id' },
    policyTypeId: { table: 'generalKeyValueStore', field: 'id' },
  },
  handler: 'createGeneralDiscountWithMapping',
},

'motor-rto': {
  table: 'motorRto',
  requiredFields: ['name', 'cityId','rtoCode','rtoRegionId','rtoZoneId'],
  foreignKeys: {
    cityId: { table: 'generalCity', field: 'id' },
   
   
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
    requiredFields: ['name', ],
   
    handler: 'createGeneralCoverageWithMapping',
  },

 'general-bank-branch-address': {
    table: 'generalBankBranch',
    requiredFields: [
      'branch.name',
      'address.addressLine1',
      'address.cityId',
    ],
    handler: 'createBranchWithAddress',
  },
 'general-bank': {
  table: 'generalBank',
  requiredFields: ['name'],
  uniqueFields: ['name'],
  handler: 'createGeneralBank',
},

"general-insurer": {
  table: "generalInsurer",
  requiredFields: ["companyName"],
  uniqueFields: ["companyName"],
  handler: "createInsurerMaster",
},
'motor-make': {
  table: 'motorMake',
  requiredFields: ['name'],
  uniqueFields: ['name'],
  handler: 'createmake',
},
'motor-model': {
  table: 'motorModel',
  requiredFields: ['name', 'motorMakeId', 'motorCategoryId'],
  uniqueFields: ['name', 'motorMakeId'],
  foreignKeys: {
    motorMakeId: { table: 'motorMake', field: 'id' },
    motorCategoryId: { table: 'generalKeyValueStore', field: 'id' },
  },
  handler: 'createmodel',
},
'motor-variant': {
  table: 'motorVariant',
  requiredFields: [
    'name',
    'motorModelId',
    'motorCategoryId',
    'fuelTypeId',
    'bodyTypeId'
  ],
  foreignKeys: {
    motorModelId: { table: 'motorModel', field: 'id' },
    motorCategoryId: { table: 'generalKeyValueStore', field: 'id' },
    fuelTypeId: { table: 'motorKeyValueStore', field: 'id' },
    bodyTypeId: { table: 'motorBodyType', field: 'id' },
  },
  handler: 'createVariant',
},
'general-key-value-category': {
  table: 'generalKeyValueCategory',
  requiredFields: ['categoryName', 'code'],
  uniqueFields: ['categoryName', 'code'],
  handler: 'createGeneralKeyValueCategory',
},
'motor-key-value-category': {
  table: 'motorKeyValueCategory',
  requiredFields: ['categoryName', 'code'],
  uniqueFields: ['categoryName', 'code'],
  handler: 'createMotorKeyValueCategory',
},
'general-document': {
  table: 'generalDocument',
  requiredFields: ['entityTypeId', 'entityId', 'documentType', 'title', 'fileUrl'],
  foreignKeys: {
    entityTypeId: { table: 'generalEntityType', field: 'id' },
  },
  handler: 'createGeneralDocument',
},

};
