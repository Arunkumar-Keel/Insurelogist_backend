import { BulkUploadConfig } from '@app/shared/interfaces/configs-handler.interface';
import * as Handlers from './bulk-upload.handlers';

export const BULK_UPLOAD_CONFIG: BulkUploadConfig = {
  'insurer-bank': {
    table: 'motorBodyStyle',
    requiredFields: ['iplInsurerId', 'iplBankId', 'insurerBankId', 'name'],
  },
  'body-types': {
    table: 'motorBodyType',
    requiredFields: ['iplBodyTypeId', 'name'],
  },
  'insurer-country': {
    table: 'insurerCountry',
    requiredFields: ['gInsurerId', 'gCountryId', 'code', 'name', 'countryCode'],
    handler: 'createInsurerCountry',
  },
  'insurer-state': {
    table: 'insurerState',
    requiredFields: [
      'iplInsurerId',
      'iplStateId',
      'insurerCountryId',
      'countryId',
      'insurerStateId',
      'name',
      'code',
    ],
    handler: 'createInsurerState',
  },
  'insurer-district': {
    table: 'insurerDistrict',
    requiredFields: [
      'gInsurerId',
      'gDistrictId',
      'code',
      'name',
      'iStateId',
    ],
    handler: 'createInsurerDistrict',
  },
  'insurer-city': {
    table: 'insurerCity',
    requiredFields: [
      'gInsurerId',
      'gCityId',
      'code',
      'name',
      'iDistrictId',
    ],
    handler: 'createInsurerCity',
  },
  'insurer-pincode': {
    table: 'insurerPinCode',
    requiredFields: [
      'iplInsurerId',
      'iplPincodeId',
      'insurerCityId',
      'cityId',
      'insurerDistrictId',
      'districtId',
      'insurerStateId',
      'stateId',
      'insurerCountryId',
      'countryId',
      'pinCode',
    ],
    handler: 'createInsurerPinCode',
  },
  'insurer-make': {
    table: 'insurerPinCode',
    requiredFields: [
      'iplInsurerId',
      'iplMakeId',
      'insurerMakeId',
      'name',
    ],
    handler: 'createInsurerPinCode',
  },
  'insurer-rto': {
    table: 'insurerRto',
    requiredFields: [
      'iplInsurerId',
      'iplRtoId',
      'insurerRtoId',
      'rtoCode',
      'rtoName',
      'rtoRegionId',
      'insurerZoneId',
      'insurerRtoRegionId',
      'rtoZoneId',
      'insurerCityId',
      'cityId',
      'insurerDistrictId',
      'districtId',
      'insurerStateId',
      'stateId',
    ],
    handler: 'createInsurerRTO',
  },
  'insurer-addon': {
    table: 'insurerAddon',
    requiredFields: [
      'insurerAddon.gInsurerId',
      'insurerAddon.gAddonId',
      'insurerAddon.name',
      'insurerAddon.code',
      'insurerAddonMap.gProductId',
      'insurerAddonMap.gPolicyTypeId'
    ],
    handler: 'createInsurerAddon',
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
  },
  'insurer-discount': {
    table: 'insurerDiscount',
    requiredFields: [
      'insurerDiscount.gInsurerId',
      'insurerDiscount.gDiscountId',
      'insurerDiscount.name',
      'insurerDiscount.code',
      'insurerDiscountMap.gProductId',
      'insurerDiscountMap.gPolicyTypeId'
    ],
    handler: 'createInsurerDiscount',
  },
};