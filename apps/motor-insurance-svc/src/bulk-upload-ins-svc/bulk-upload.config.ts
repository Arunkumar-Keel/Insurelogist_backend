import { BulkUploadConfig } from '@app/shared/interfaces/configs-handler.interface';

export const BULK_UPLOAD_CONFIG: BulkUploadConfig = {
  'insurer-bank': {
    table: 'insurerBank',
    requiredFields: ['gInsurerId', 'gBankId', 'code', 'name'],
    handler: 'createInsurerBank'
  },

  'insurer-bank-branch': {
    table: 'insurerBankBranch',
    requiredFields: ['gInsurerId', 'gBankBranchId', 'code', 'name', 'iBankId'],
    handler: 'createInsurerBankBranch',
    foreignKeys: {
      iBankId: { table: 'insurerBank', field: 'id' },
    },
  },

  'insurer-body-types': {
    table: 'insurerBodyType',
    requiredFields: ['gInsurerId', 'mBodyTypeId', 'code', 'name'],
    handler: 'createInsurerBodyType'
  },

  'insurer-body-style': {
    table: 'insurerBodyStyle',
    requiredFields: ['gInsurerId', 'mBodyStyleId', 'code', 'name', 'iBodyTypeId'],
    handler: 'createInsurerBodyStyle',
    foreignKeys: {
      iBodyTypeId: { table: 'insurerBodyType', field: 'id' },
    },
  },

  'insurer-country': {
    table: 'insurerCountry',
    requiredFields: ['gInsurerId', 'gCountryId', 'code', 'name', 'countryCode'],
    handler: 'createInsurerCountry'
  },

  'insurer-financer': {
    table: 'insurerFinancer',
    requiredFields: ['gInsurerId', 'gFinancerId', 'code', 'name'],
    handler: 'createInsurerFinancer'
  },

  'insurer-state': {
    table: 'insurerState',
    requiredFields: ['gInsurerId', 'gStateId', 'code', 'name', 'stateCode', 'iCountryId'],
    handler: 'createInsurerState',
    foreignKeys: {
      iCountryId: { table: 'insurerCountry', field: 'id' },
    },
  },

  'insurer-district': {
    table: 'insurerDistrict',
    requiredFields: ['gInsurerId', 'gDistrictId', 'code', 'name', 'iStateId'],
    handler: 'createInsurerDistrict',
    foreignKeys: {
      iStateId: { table: 'insurerState', field: 'id' },
    },
  },

  'insurer-city': {
    table: 'insurerCity',
    requiredFields: ['gInsurerId', 'gCityId', 'code', 'name', 'iDistrictId'],
    handler: 'createInsurerCity',
    foreignKeys: {
      iDistrictId: { table: 'insurerDistrict', field: 'id' },
    },
  },

  'insurer-pincode': {
    table: 'insurerPinCode',
    requiredFields: ['gInsurerId', 'gPincodeId', 'code', 'pinCode', 'iCityId'],
    handler: 'createInsurerPinCode',
    foreignKeys: {
      iCityId: { table: 'insurerCity', field: 'id' },
    },
  },

  'insurer-make': {
    table: 'insurerMake',
    requiredFields: ['gInsurerId', 'mMakeId', 'code', 'name'],
    handler: 'createInsurerMake'
  },

  'insurer-model': {
    table: 'insurerModel',
    requiredFields: ['gInsurerId', 'mModelId', 'code', 'name', 'iMakeId'],
    handler: 'createInsurerModel',
    foreignKeys: {
      mModelId: { table: 'motorModel', field: 'id' },
      iMakeId: { table: 'insurerMake', field: 'id' },
    },
  },

  'insurer-variant': {
    table: 'insurerVariant',
    requiredFields: [
      'gInsurerId',
      'mVariantId',
      'code',
      'name',
      'iModelId',
      'iFuelTypeId',
      'iBodyTypeId',
      'iBodyStyleId',
      'engineCapacity',
      'seatCapacity',
      'carryingCapacity',
      'wheels',
      'launchYear',
    ],
    handler: 'createInsurerVariant',
    foreignKeys: {
      iModelId: { table: 'insurerModel', field: 'id' },
      iFuelTypeId: { table: 'insurerKeyValueStore', field: 'id' },
      iBodyTypeId: { table: 'insurerBodyType', field: 'id' },
      iBodyStyleId: { table: 'insurerKeyValueStore', field: 'id' },
    },
  },

  'insurer-rto': {
    table: 'insurerRto',
    requiredFields: [
      'gInsurerId',
      'mRtoId',
      'code',
      'rtoCode',
      'rtoName',
      'iCityId',
    ],
    handler: 'createInsurerRTO',
    foreignKeys: {
      iCityId: { table: 'insurerCity', field: 'id' },
      // Note: iRtoRegionId and iRtoZoneId are optional
    },
  },

  'insurer-addon': {
    table: 'insurerAddon',
    requiredFields: [
      'insurerAddon.gInsurerId',
      'insurerAddon.gAddonId',
      'insurerAddon.name',
      'insurerAddon.code',
      'insurerAddonMap.gProductId',
      'insurerAddonMap.gPolicyTypeId',
    ],
    handler: 'createInsurerAddon',
    foreignKeys: {
      'insurerAddon.gInsurerId': { table: 'insurer', field: 'id' },
      'insurerAddon.gAddonId': { table: 'generalAddon', field: 'id' },
      'insurerAddonMap.gProductId': { table: 'generalKeyValueStore', field: 'id' },
      'insurerAddonMap.gPolicyTypeId': { table: 'generalKeyValueStore', field: 'id' },
    },
  },

  'insurer-coverage': {
    table: 'insurerCoverage',
    requiredFields: [
      'insurerCoverage.gInsurerId',
      'insurerCoverage.gCoverageId',
      'insurerCoverage.name',
      'insurerCoverage.code',
      'insurerCoverage.gCoverageTypeId',
      'insurerCoverageMap.gProductId',
      'insurerCoverageMap.gPolicyTypeId',
    ],
    handler: 'createInsurerCoverage',
    foreignKeys: {
      'insurerCoverage.gInsurerId': { table: 'insurer', field: 'id' },
      'insurerCoverage.gCoverageId': { table: 'generalCoverage', field: 'id' },
      'insurerCoverage.gCoverageTypeId': { table: 'generalKeyValueStore', field: 'id' },
      'insurerCoverageMap.gProductId': { table: 'generalKeyValueStore', field: 'id' },
      'insurerCoverageMap.gPolicyTypeId': { table: 'generalKeyValueStore', field: 'id' },
    },
  },

  'insurer-discount': {
    table: 'insurerDiscount',
    requiredFields: [
      'insurerDiscount.gInsurerId',
      'insurerDiscount.gDiscountId',
      'insurerDiscount.name',
      'insurerDiscount.code',
      'insurerDiscountMap.gProductId',
      'insurerDiscountMap.gPolicyTypeId',
    ],
    handler: 'createInsurerDiscount',
    foreignKeys: {
      'insurerDiscount.gInsurerId': { table: 'insurer', field: 'id' },
      'insurerDiscount.gDiscountId': { table: 'generalDiscount', field: 'id' },
      'insurerDiscountMap.gProductId': { table: 'generalKeyValueStore', field: 'id' },
      'insurerDiscountMap.gPolicyTypeId': { table: 'generalKeyValueStore', field: 'id' },
    },
  },

  'insurer-PreviousInsurer': {
    table: 'insurerPreviousInsurer',
    requiredFields: ['gInsurerId', 'gPrevInsId', 'code', 'prevInsurerName', 'businessType'],
    handler: 'createInsurerPrevInsurer'
  },

  'insurer-keyValueCategory': {
    table: 'insurerKeyValueCategory',
    requiredFields: [
      'gInsurerId',
      'categoryName',
      'code',
      'description',
    ],
    handler: 'createInsurerKVCategory'
  },

  'insurer-keyValueStore': {
    table: 'insurerKeyValueStore',
    requiredFields: ['gInsurerId', 'categoryId', 'baseKvsId', 'code', 'keyName'],
    handler: 'createInsurerKVStore',
    foreignKeys: {
      categoryId: { table: 'insurerKeyValueCategory', field: 'id' },
      // Note: parentKeyId is optional and validated in handler
    },
  },
};
