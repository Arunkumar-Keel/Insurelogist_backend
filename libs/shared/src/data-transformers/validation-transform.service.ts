import { Injectable, BadRequestException } from '@nestjs/common';
import { ResponseFactory } from '../factories/response.factory';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

@Injectable()
export class ValidationTransformService {
  validateRequired(
    value: any,
    fieldName: string = 'Field',
  ): ValidationResult {
    const isValid = value !== null && value !== undefined && value !== '';
    return {
      isValid,
      error: isValid ? undefined : `${fieldName} is required`,
    };
  }

  validateNumberRange(
    value: number,
    min: number,
    max: number,
    fieldName: string = 'Value',
  ): ValidationResult {
    const isValid = value >= min && value <= max;
    return {
      isValid,
      error: isValid
        ? undefined
        : `${fieldName} must be between ${min} and ${max}`,
    };
  }

  validateEnum<T>(
    value: T,
    allowedValues: T[],
    fieldName: string = 'Value',
  ): ValidationResult {
    const isValid = allowedValues.includes(value);
    return {
      isValid,
      error: isValid
        ? undefined
        : `${fieldName} must be one of: ${allowedValues.join(', ')}`,
    };
  }

  validateRegex(
    value: string,
    pattern: RegExp,
    fieldName: string = 'Value',
    errorMessage?: string,
  ): ValidationResult {
    const isValid = pattern.test(value);
    return {
      isValid,
      error: isValid
        ? undefined
        : errorMessage || `${fieldName} format is invalid`,
    };
  }

  validatePhoneNumber(
    value: string,
    countryCode: 'IN' | 'US' | 'INTERNATIONAL' = 'IN',
  ): ValidationResult {
    const patterns = {
      IN: /^[6-9]\d{9}$/, // Indian mobile number
      US: /^[2-9]\d{9}$/, // US phone number
      INTERNATIONAL: /^\+?[1-9]\d{1,14}$/, // E.164 format
    };

    const pattern = patterns[countryCode];
    const isValid = pattern.test(value);

    return {
      isValid,
      error: isValid
        ? undefined
        : `Invalid ${countryCode} phone number format`,
    };
  }

  validateEmail(value: string): ValidationResult {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(value);

    return {
      isValid,
      error: isValid ? undefined : 'Invalid email format',
    };
  }

  validatePincode(
    value: string,
    country: 'IN' | 'US' = 'IN',
  ): ValidationResult {
    const patterns = {
      IN: /^[1-9][0-9]{5}$/, // Indian pincode (6 digits)
      US: /^\d{5}(-\d{4})?$/, // US ZIP code
    };

    const pattern = patterns[country];
    const isValid = pattern.test(value);

    return {
      isValid,
      error: isValid ? undefined : `Invalid ${country} pincode format`,
    };
  }

throwIfNotValid(
  value: any,
  validator: (input: any) => ValidationResult
): void {
  const result = validator(value);

  if (!result.isValid) {
    throw ResponseFactory.badRequest(result.error ?? 'Validation failed');
  }
}

  // Composite validation
  validateAll(validations: ValidationResult[]): ValidationResult {
    const errors = validations
      .filter((v) => !v.isValid)
      .map((v) => v.error)
      .filter(Boolean);

    return {
      isValid: errors.length === 0,
      error: errors.length > 0 ? errors.join('; ') : undefined,
    };
  }

  // Custom validator
  validateCustom(
    value: any,
    validator: (val: any) => boolean,
    errorMessage: string,
  ): ValidationResult {
    const isValid = validator(value);
    return {
      isValid,
      error: isValid ? undefined : errorMessage,
    };
  }

  // Length validation
  validateLength(
    value: string,
    min: number,
    max: number,
    fieldName: string = 'Value',
  ): ValidationResult {
    const length = value?.length || 0;
    const isValid = length >= min && length <= max;

    return {
      isValid,
      error: isValid
        ? undefined
        : `${fieldName} length must be between ${min} and ${max} characters`,
    };
  }

  // URL validation
  validateURL(value: string): ValidationResult {
    try {
      new URL(value);
      return { isValid: true };
    } catch {
      return { isValid: false, error: 'Invalid URL format' };
    }
  }

  // Date validation
  validateDateRange(
    date: Date | string,
    minDate?: Date,
    maxDate?: Date,
  ): ValidationResult {
    const dateObj = new Date(date);
    
    if (isNaN(dateObj.getTime())) {
      return { isValid: false, error: 'Invalid date' };
    }

    if (minDate && dateObj < minDate) {
      return {
        isValid: false,
        error: `Date must be after ${minDate.toISOString()}`,
      };
    }

    if (maxDate && dateObj > maxDate) {
      return {
        isValid: false,
        error: `Date must be before ${maxDate.toISOString()}`,
      };
    }

    return { isValid: true };
  }
}