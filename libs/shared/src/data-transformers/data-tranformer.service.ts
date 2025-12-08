import { Injectable } from '@nestjs/common';

import { BasicTransformService } from './basic.transform.service';
import { DateTransformService } from './date-transform.service';
import { ObjectTransformService } from './object-transform.service';
import { ArrayTransformService } from './array-transform.service';
import { ApiTransformService } from './api-transform.service';
import { ValidationTransformService } from './validation-transform.service';
import { SanitizationService } from './sanitization.service';
import { CryptoTransformService } from './crypto-transform.service';
import { InsuranceTransformService } from './insurance-transform.service';
@Injectable()
export class DataTransformerService {
  constructor(
    private readonly basicTransform: BasicTransformService,
    private readonly dateTransform: DateTransformService,
    private readonly objectTransform: ObjectTransformService,
    private readonly arrayTransform: ArrayTransformService,
    private readonly apiTransform: ApiTransformService,
    private readonly validationTransform: ValidationTransformService,
    private readonly sanitization: SanitizationService,
    private readonly cryptoTransform: CryptoTransformService,
    private readonly insuranceTransform: InsuranceTransformService
  ) {}

  /**
   * Transform a value using the specified transformation code
   * @param value - The value to transform
   * @param transformCode - The transformation code (e.g., 'to_upper', 'trim')
   * @param config - Optional configuration for the transformation
   * @returns The transformed value
   */
  transform(value: any, transformCode: string, config?: any): any {
    console.log(value,transformCode,"value,transformCode")
    // ========================================================================
    // STRING TRANSFORMATIONS (BasicTransformService)
    // ========================================================================
    if (transformCode === 'to_upper') return this.basicTransform.toUpperCase(value);
    if (transformCode === 'to_lower') return this.basicTransform.toLowerCase(value);
    if (transformCode === 'trim') return this.basicTransform.trim(value);
    if (transformCode === 'capitalize') return this.basicTransform.capitalize(value);
    if (transformCode === 'camel_case') return this.basicTransform.camelCase(value);
    if (transformCode === 'snake_case') return this.basicTransform.snakeCase(value);
    if (transformCode === 'kebab_case') return this.basicTransform.kebabCase(value);
    if (transformCode === 'remove_spaces') return this.basicTransform.removeSpaces(value);
    if (transformCode === 'mask_string') return this.basicTransform.maskString(value, config?.visibleChars, config?.maskChar);
    if (transformCode === 'substring') return this.basicTransform.substring(value, config?.start, config?.end);
    if (transformCode === 'replace') return this.basicTransform.replace(value, config?.searchValue, config?.replaceValue);

    // ========================================================================
    // NUMBER TRANSFORMATIONS (BasicTransformService)
    // ========================================================================
    if (transformCode === 'to_number') return this.basicTransform.toNumber(value);
    if (transformCode === 'to_float') return this.basicTransform.toFloat(value, config?.decimals);
    if (transformCode === 'to_int') return this.basicTransform.toInt(value);
    if (transformCode === 'round') return this.basicTransform.round(value, config?.decimals);
    if (transformCode === 'floor') return this.basicTransform.floor(value);
    if (transformCode === 'ceil') return this.basicTransform.ceil(value);
    if (transformCode === 'percentage_to_decimal') return this.basicTransform.percentageToDecimal(value);
    if (transformCode === 'decimal_to_percentage') return this.basicTransform.decimalToPercentage(value);

    // ========================================================================
    // BOOLEAN TRANSFORMATIONS (BasicTransformService)
    // ========================================================================
    if (transformCode === 'to_boolean') return this.basicTransform.toBoolean(value);
    if (transformCode === 'boolean_to_yes_no') return this.basicTransform.booleanToYesNo(value);
    if (transformCode === 'yes_no_to_boolean') return this.basicTransform.yesNoToBoolean(value);

    // ========================================================================
    // DATE TRANSFORMATIONS (DateTransformService)
    // ========================================================================
    if (transformCode === 'to_iso_date') return this.dateTransform.toISODate(value);
    if (transformCode === 'to_unix_timestamp') return this.dateTransform.toUnixTimestamp(value);
    if (transformCode === 'date_format') return this.dateTransform.formatDate(value, config?.format);
    if (transformCode === 'parse_date') return this.dateTransform.parseDate(value, config?.format);
    if (transformCode === 'add_days') return this.dateTransform.addDays(value, config?.days);
    if (transformCode === 'subtract_days') return this.dateTransform.subtractDays(value, config?.days);
    if (transformCode === 'convert_timezone') return this.dateTransform.convertTimeZone(value, config?.from, config?.to);
    if (transformCode === 'date_to_ddmmyyyy') return this.dateTransform.dateToDDMMYYYY(value);
    if (transformCode === 'date_to_yyyymmdd') return this.dateTransform.dateToYYYYMMDD(value);
    if (transformCode === 'date_to_human_readable') return this.dateTransform.dateToHumanReadable(value);

    // ========================================================================
    // OBJECT TRANSFORMATIONS (ObjectTransformService)
    // ========================================================================
    if (transformCode === 'pick') return this.objectTransform.pick(value, config?.keys);
    if (transformCode === 'omit') return this.objectTransform.omit(value, config?.keys);
    if (transformCode === 'rename_key') return this.objectTransform.renameKey(value, config?.oldKey, config?.newKey);
    if (transformCode === 'map_keys') return this.objectTransform.mapKeys(value, config?.mapping);
    if (transformCode === 'filter_null') return this.objectTransform.filterNull(value);
    if (transformCode === 'remove_undefined') return this.objectTransform.removeUndefined(value);
    if (transformCode === 'flatten_object') return this.objectTransform.flattenObject(value);
    if (transformCode === 'unflatten_object') return this.objectTransform.unflattenObject(value);
    if (transformCode === 'sort_by_key') return this.objectTransform.sortByKey(value);
    if (transformCode === 'sort_by_value') return this.objectTransform.sortByValue(value);

    // ========================================================================
    // ARRAY TRANSFORMATIONS (ArrayTransformService)
    // ========================================================================
    if (transformCode === 'map') return this.arrayTransform.map(value, config?.fn);
    if (transformCode === 'filter') return this.arrayTransform.filter(value, config?.fn);
    if (transformCode === 'reduce') return this.arrayTransform.reduce(value, config?.fn, config?.initial);
    if (transformCode === 'sort') return this.arrayTransform.sort(value, config?.fn);
    if (transformCode === 'unique') return this.arrayTransform.unique(value);
    if (transformCode === 'chunk') return this.arrayTransform.chunk(value, config?.size);
    if (transformCode === 'group_by') return this.arrayTransform.groupBy(value, config?.key);
    if (transformCode === 'paginate') return this.arrayTransform.paginate(value, config?.page, config?.size);
    if (transformCode === 'merge_arrays') return this.arrayTransform.mergeArrays(value, config?.arrays);
    if (transformCode === 'difference') return this.arrayTransform.difference(value, config?.array);
    if (transformCode === 'intersection') return this.arrayTransform.intersection(value, config?.array);

    // ========================================================================
    // API-SPECIFIC TRANSFORMATIONS (ApiTransformService)
    // ========================================================================
    if (transformCode === 'normalize_headers') return this.apiTransform.normalizeHeaders(value);
    if (transformCode === 'add_header') return this.apiTransform.addHeader(value, config?.key, config?.value);
    if (transformCode === 'remove_header') return this.apiTransform.removeHeader(value, config?.key);
    if (transformCode === 'convert_auth_schema') return this.apiTransform.convertAuthSchema(value, config?.fromSchema , config?.toSchema);
    if (transformCode === 'encode_query_params') return this.apiTransform.encodeQueryParams(value);
    if (transformCode === 'camel_to_snake_params') return this.apiTransform.camelToSnakeParams(value);
    if (transformCode === 'snake_to_camel_params') return this.apiTransform.snakeToCamelParams(value);
    if (transformCode === 'clean_empty_params') return this.apiTransform.cleanEmptyParams(value);
    if (transformCode === 'camel_to_snake') return this.apiTransform.camelToSnake(value);
    if (transformCode === 'snake_to_camel') return this.apiTransform.snakeToCamel(value);
    if (transformCode === 'convert_enums') return this.apiTransform.convertEnums(value, config?.mapping);
    if (transformCode === 'map_third_party_keys') return this.apiTransform.mapThirdPartyKeys(value, config?.mapping);
    if (transformCode === 'map_values') return this.apiTransform.mapValues(value, config?.mapping);
    if (transformCode === 'drop_internal_fields') return this.apiTransform.dropInternalFields(value, config?.fields);
    if (transformCode === 'mask_sensitive_fields') return this.apiTransform.maskSensitiveFields(value, config?.fields);
    if (transformCode === 'replace_empty_with_null') return this.apiTransform.replaceEmptyWithNull(value);

    // ========================================================================
    // VALIDATION TRANSFORMATIONS (ValidationTransformService)
    // ========================================================================
    if (transformCode === 'validate_required') return this.validationTransform.validateRequired(value);
    if (transformCode === 'validate_number_range') return this.validationTransform.validateNumberRange(value, config?.min, config?.max);
    if (transformCode === 'validate_enum') return this.validationTransform.validateEnum(value, config?.values);
    if (transformCode === 'validate_regex') return this.validationTransform.validateRegex(value, config?.pattern);
    if (transformCode === 'validate_phone_number') return this.validationTransform.validatePhoneNumber(value);
    if (transformCode === 'validate_email') return this.validationTransform.validateEmail(value);
    if (transformCode === 'validate_pincode') return this.validationTransform.validatePincode(value);
    if (transformCode === 'throw_if_not_valid') return this.validationTransform.throwIfNotValid(value, config?.validator);

    // ========================================================================
    // SECURITY TRANSFORMATIONS (SanitizationService + CryptoTransformService)
    // ========================================================================
    if (transformCode === 'sanitize_html') return this.sanitization.sanitizeHTML(value);
    if (transformCode === 'escape_special_chars') return this.sanitization.escapeSpecialChars(value);
    if (transformCode === 'normalize_whitespace') return this.sanitization.normalizeWhitespace(value);
    if (transformCode === 'hash_sha256') return this.cryptoTransform.hashSHA256(value);
    if (transformCode === 'hash_md5') return this.cryptoTransform.hashMD5(value);
    if (transformCode === 'encrypt_aes') return this.cryptoTransform.encryptAES(value, config?.key);
    if (transformCode === 'decrypt_aes') return this.cryptoTransform.decryptAES(value, config?.key);
    if (transformCode === 'jwt_sign') return this.cryptoTransform.jwtSign(value, config?.secret);
    if (transformCode === 'jwt_verify') return this.cryptoTransform.jwtVerify(value, config?.secret);
    if (transformCode === 'generate_signature') return this.cryptoTransform.generateSignature(value, config?.key);
    if (transformCode === 'hmac_sha256') return this.cryptoTransform.HMAC_SHA256(value, config?.key);

    // ========================================================================
    // INSURANCE-SPECIFIC TRANSFORMATIONS (InsuranceTransformService)
    // ========================================================================
    if (transformCode === 'normalize_vehicle_number') return this.insuranceTransform.normalizeVehicleNumber(value);
    if (transformCode === 'normalize_chassis_number') return this.insuranceTransform.normalizeChassisNumber(value);
    if (transformCode === 'normalize_engine_number') return this.insuranceTransform.normalizeEngineNumber(value);
    if (transformCode === 'format_mobile_for_insurer') return this.insuranceTransform.formatMobileNumberForInsurer(value);
    if (transformCode === 'calculate_age_from_dob') return this.insuranceTransform.calculateAgeFromDOB(value);
    if (transformCode === 'round_premium_to_nearest_rupee') return this.insuranceTransform.roundPremiumToNearestRupee(value);
    if (transformCode === 'round_premium_to_nearest_ten') return this.insuranceTransform.roundPremiumToNearestTen(value);
    if (transformCode === 'convert_premium_breakup') return this.insuranceTransform.convertPremiumBreakup(value, config);
    if (transformCode === 'calculate_gst') return this.insuranceTransform.calculateGST(value, config?.rate);
    if (transformCode === 'calculate_idv') return this.insuranceTransform.calculateIDV(value, config);
    if (transformCode === 'calculate_discounts') return this.insuranceTransform.calculateDiscounts(value, config);
    if (transformCode === 'split_address_line') return this.insuranceTransform.splitAddressLine(value, config?.maxLength);
    if (transformCode === 'format_address_for_insurer') return this.insuranceTransform.formatAddressForInsurer(value, config);

    // ========================================================================
    // ENUM MAPPING (Special Case)
    // ========================================================================
    if (transformCode === 'enum_map' && config?.mapping) {
      return config.mapping[value] ?? value;
    }

    throw new Error(`Unknown transform code: ${transformCode}`);
  }

  /**
   * Get a list of all available transformation codes
   */
  getAvailableTransforms(): string[] {
    return [
      // String
      'to_upper', 'to_lower', 'trim', 'capitalize', 'camel_case', 'snake_case', 
      'kebab_case', 'remove_spaces', 'mask_string', 'substring', 'replace',
      // Number
      'to_number', 'to_float', 'to_int', 'round', 'floor', 'ceil', 
      'percentage_to_decimal', 'decimal_to_percentage',
      // Boolean
      'to_boolean', 'boolean_to_yes_no', 'yes_no_to_boolean',
      // Date
      'to_iso_date', 'to_unix_timestamp', 'format_date', 'parse_date', 
      'add_days', 'subtract_days', 'convert_timezone', 'date_to_ddmmyyyy', 
      'date_to_yyyymmdd', 'date_to_human_readable',
      // Object
      'pick', 'omit', 'rename_key', 'map_keys', 'filter_null', 'remove_undefined', 
      'flatten_object', 'unflatten_object', 'sort_by_key', 'sort_by_value',
      // Array
      'map', 'filter', 'reduce', 'sort', 'unique', 'chunk', 'group_by', 
      'paginate', 'merge_arrays', 'difference', 'intersection',
      // API
      'normalize_headers', 'add_header', 'remove_header', 'convert_auth_schema', 
      'encode_query_params', 'camel_to_snake_params', 'snake_to_camel_params', 
      'clean_empty_params', 'camel_to_snake', 'snake_to_camel', 'convert_enums', 
      'map_third_party_keys', 'map_values', 'drop_internal_fields', 
      'mask_sensitive_fields', 'replace_empty_with_null',
      // Validation
      'validate_required', 'validate_number_range', 'validate_enum', 'validate_regex', 
      'validate_phone_number', 'validate_email', 'validate_pincode', 'throw_if_not_valid',
      // Security
      'sanitize_html', 'escape_special_chars', 'normalize_whitespace', 'hash_sha256', 
      'hash_md5', 'encrypt_aes', 'decrypt_aes', 'jwt_sign', 'jwt_verify', 
      'generate_signature', 'hmac_sha256',
      // Insurance
      'normalize_vehicle_number', 'normalize_chassis_number', 'normalize_engine_number', 
      'format_mobile_for_insurer', 'calculate_age_from_dob', 'round_premium_to_nearest_rupee', 
      'round_premium_to_nearest_ten', 'convert_premium_breakup', 'calculate_gst', 
      'calculate_idv', 'calculate_discounts', 'split_address_line', 'format_address_for_insurer',
      // Special
      'enum_map'
    ];
  }
}
