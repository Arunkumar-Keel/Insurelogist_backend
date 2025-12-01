import { Injectable } from '@nestjs/common';

interface PremiumBreakup {
  basicPremium: number;
  gst: number;
  totalPremium: number;
  gstPercentage?: number;
}

interface DiscountResult {
  originalPremium: number;
  discountAmount: number;
  discountPercentage: number;
  finalPremium: number;
}

interface AddressComponents {
  line1: string;
  line2: string;
  line3: string;
}

@Injectable()
export class InsuranceTransformService {
  /**
   * Normalizes vehicle registration number to standard format
   * Removes spaces, special characters, and converts to uppercase
   * @param vehicleNumber - Raw vehicle number
   * @returns Normalized vehicle number (e.g., "TN01AB1234")
   */
  normalizeVehicleNumber(vehicleNumber: string | null | undefined): string {
    if (!vehicleNumber) return '';

    // Remove all spaces, hyphens, and special characters
    let normalized = vehicleNumber
      .toString()
      .replace(/[\s\-_.]/g, '')
      .toUpperCase()
      .trim();

    // Remove any non-alphanumeric characters
    normalized = normalized.replace(/[^A-Z0-9]/g, '');

    return normalized;
  }

  /**
   * Normalizes chassis number to standard format
   * Removes spaces, converts to uppercase
   * @param chassisNumber - Raw chassis number
   * @returns Normalized chassis number (17 characters for VIN)
   */
  normalizeChassisNumber(chassisNumber: string | null | undefined): string {
    if (!chassisNumber) return '';

    // Remove all spaces and special characters
    let normalized = chassisNumber
      .toString()
      .replace(/[\s\-_.]/g, '')
      .toUpperCase()
      .trim();

    // Remove non-alphanumeric characters
    normalized = normalized.replace(/[^A-Z0-9]/g, '');

    return normalized;
  }

  /**
   * Normalizes engine number to standard format
   * Removes spaces, special characters, and converts to uppercase
   * @param engineNumber - Raw engine number
   * @returns Normalized engine number
   */
  normalizeEngineNumber(engineNumber: string | null | undefined): string {
    if (!engineNumber) return '';

    // Remove all spaces and special characters
    let normalized = engineNumber
      .toString()
      .replace(/[\s\-_.]/g, '')
      .toUpperCase()
      .trim();

    // Remove non-alphanumeric characters
    normalized = normalized.replace(/[^A-Z0-9]/g, '');

    return normalized;
  }

  /**
   * Formats mobile number for insurer requirements
   * Removes country code, spaces, and special characters
   * Validates 10-digit Indian mobile number
   * @param mobileNumber - Raw mobile number
   * @returns Formatted 10-digit mobile number or empty string if invalid
   */
  formatMobileNumberForInsurer(
    mobileNumber: string | number | null | undefined,
  ): string {
    if (!mobileNumber) return '';

    // Convert to string and remove all non-digit characters
    let cleaned = mobileNumber.toString().replace(/\D/g, '');

    // Remove country code if present (91 for India)
    if (cleaned.startsWith('91') && cleaned.length === 12) {
      cleaned = cleaned.substring(2);
    }

    // Remove leading 0 if present
    if (cleaned.startsWith('0') && cleaned.length === 11) {
      cleaned = cleaned.substring(1);
    }

    // Validate 10-digit number starting with 6-9
    if (cleaned.length === 10 && /^[6-9]/.test(cleaned)) {
      return cleaned;
    }

    return ''; // Return empty string if invalid
  }

  /**
   * Calculates age from date of birth
   * @param dob - Date of birth (YYYY-MM-DD, DD/MM/YYYY, or Date object)
   * @param asOnDate - Reference date (default: today)
   * @returns Age in completed years
   */
  calculateAgeFromDOB(
    dob: string | Date | null | undefined,
    asOnDate: string | Date = new Date(),
  ): number {
    if (!dob) return 0;

    let dobDate: Date;

    // Parse DOB
    if (dob instanceof Date) {
      dobDate = dob;
    } else {
      const dobStr = dob.toString().trim();

      // Try DD/MM/YYYY format (common in India)
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(dobStr)) {
        const [day, month, year] = dobStr.split('/');
        dobDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      }
      // Try YYYY-MM-DD format
      else if (/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) {
        dobDate = new Date(dobStr);
      }
      // Try parsing as Date
      else {
        dobDate = new Date(dobStr);
      }
    }

    // Parse reference date
    const refDate = asOnDate instanceof Date ? asOnDate : new Date(asOnDate);

    // Validate dates
    if (isNaN(dobDate.getTime()) || isNaN(refDate.getTime())) {
      return 0;
    }

    // Calculate age
    let age = refDate.getFullYear() - dobDate.getFullYear();
    const monthDiff = refDate.getMonth() - dobDate.getMonth();

    // Adjust if birthday hasn't occurred this year
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && refDate.getDate() < dobDate.getDate())
    ) {
      age--;
    }

    return Math.max(0, age); // Return 0 if negative
  }

  /**
   * Rounds premium amount to nearest rupee
   * Handles standard rounding, ceiling, and floor options
   * @param premium - Premium amount
   * @param method - Rounding method: 'standard', 'ceil', 'floor' (default: 'standard')
   * @returns Rounded premium amount
   */
  roundPremiumToNearestRupee(
    premium: number | null | undefined,
    method: 'standard' | 'ceil' | 'floor' = 'standard',
  ): number {
    if (typeof premium !== 'number' || isNaN(premium)) {
      return 0;
    }

    switch (method.toLowerCase()) {
      case 'ceil':
        return Math.ceil(premium);
      case 'floor':
        return Math.floor(premium);
      case 'standard':
      default:
        return Math.round(premium);
    }
  }

  /**
   * Rounds premium amount to nearest ten
   * @param premium - Premium amount
   * @param method - Rounding method: 'standard', 'ceil', 'floor' (default: 'standard')
   * @returns Rounded premium amount to nearest 10
   */
  roundPremiumToNearestTen(
    premium: number | null | undefined,
    method: 'standard' | 'ceil' | 'floor' = 'standard',
  ): number {
    if (typeof premium !== 'number' || isNaN(premium)) {
      return 0;
    }

    switch (method.toLowerCase()) {
      case 'ceil':
        return Math.ceil(premium / 10) * 10;
      case 'floor':
        return Math.floor(premium / 10) * 10;
      case 'standard':
      default:
        return Math.round(premium / 10) * 10;
    }
  }

  /**
   * Converts premium to breakup with GST calculation
   * @param totalPremium - Total premium amount including GST
   * @param gstPercentage - GST percentage (default: 18)
   * @returns Premium breakup object
   */
  convertPremiumBreakup(
    totalPremium: number,
    gstPercentage: number = 18,
  ): PremiumBreakup {
    if (typeof totalPremium !== 'number' || isNaN(totalPremium)) {
      return {
        basicPremium: 0,
        gst: 0,
        totalPremium: 0,
        gstPercentage,
      };
    }

    // Calculate basic premium from total (reverse calculation)
    const basicPremium = totalPremium / (1 + gstPercentage / 100);
    const gst = totalPremium - basicPremium;

    return {
      basicPremium: this.roundPremiumToNearestRupee(basicPremium),
      gst: this.roundPremiumToNearestRupee(gst),
      totalPremium: this.roundPremiumToNearestRupee(totalPremium),
      gstPercentage,
    };
  }

  /**
   * Calculates GST amount on basic premium
   * @param basicPremium - Basic premium amount (excluding GST)
   * @param gstPercentage - GST percentage (default: 18)
   * @returns GST amount
   */
  calculateGST(basicPremium: number, gstPercentage: number = 18): number {
    if (typeof basicPremium !== 'number' || isNaN(basicPremium)) {
      return 0;
    }

    const gstAmount = (basicPremium * gstPercentage) / 100;
    return this.roundPremiumToNearestRupee(gstAmount);
  }

  /**
   * Calculates Insured Declared Value (IDV) for vehicle
   * IDV = (Manufacturer's listed price - Depreciation) ± Accessories value
   * @param vehiclePrice - Current market value or manufacturer's price
   * @param depreciationPercentage - Depreciation percentage based on vehicle age
   * @param accessoriesValue - Additional accessories value (optional)
   * @returns Calculated IDV
   */
  calculateIDV(
    vehiclePrice: number,
    depreciationPercentage: number,
    accessoriesValue: number = 0,
  ): number {
    if (
      typeof vehiclePrice !== 'number' ||
      isNaN(vehiclePrice) ||
      typeof depreciationPercentage !== 'number' ||
      isNaN(depreciationPercentage)
    ) {
      return 0;
    }

    const depreciationAmount = (vehiclePrice * depreciationPercentage) / 100;
    const baseIDV = vehiclePrice - depreciationAmount;
    const finalIDV = baseIDV + (accessoriesValue || 0);

    return this.roundPremiumToNearestRupee(finalIDV);
  }

  /**
   * Calculates discount on premium
   * @param originalPremium - Original premium amount
   * @param discountPercentage - Discount percentage to apply
   * @returns Discount calculation result
   */
  calculateDiscounts(
    originalPremium: number,
    discountPercentage: number,
  ): DiscountResult {
    if (
      typeof originalPremium !== 'number' ||
      isNaN(originalPremium) ||
      typeof discountPercentage !== 'number' ||
      isNaN(discountPercentage)
    ) {
      return {
        originalPremium: 0,
        discountAmount: 0,
        discountPercentage: 0,
        finalPremium: 0,
      };
    }

    const discountAmount = (originalPremium * discountPercentage) / 100;
    const finalPremium = originalPremium - discountAmount;

    return {
      originalPremium: this.roundPremiumToNearestRupee(originalPremium),
      discountAmount: this.roundPremiumToNearestRupee(discountAmount),
      discountPercentage,
      finalPremium: this.roundPremiumToNearestRupee(finalPremium),
    };
  }

  /**
   * Splits a long address into multiple lines based on character limits
   * @param address - Full address string
   * @param line1Limit - Character limit for line 1 (default: 40)
   * @param line2Limit - Character limit for line 2 (default: 40)
   * @param line3Limit - Character limit for line 3 (default: 40)
   * @returns Address split into 3 lines
   */
  splitAddressLine(
    address: string | null | undefined,
    line1Limit: number = 40,
    line2Limit: number = 40,
    line3Limit: number = 40,
  ): AddressComponents {
    if (!address) {
      return { line1: '', line2: '', line3: '' };
    }

    const cleanAddress = address.toString().trim().replace(/\s+/g, ' ');
    const words = cleanAddress.split(' ');

    let line1 = '';
    let line2 = '';
    let line3 = '';

    let currentLine = 1;

    for (const word of words) {
      if (currentLine === 1) {
        if ((line1 + ' ' + word).trim().length <= line1Limit) {
          line1 = (line1 + ' ' + word).trim();
        } else {
          currentLine = 2;
          line2 = word;
        }
      } else if (currentLine === 2) {
        if ((line2 + ' ' + word).trim().length <= line2Limit) {
          line2 = (line2 + ' ' + word).trim();
        } else {
          currentLine = 3;
          line3 = word;
        }
      } else if (currentLine === 3) {
        if ((line3 + ' ' + word).trim().length <= line3Limit) {
          line3 = (line3 + ' ' + word).trim();
        } else {
          // If line3 exceeds limit, truncate
          break;
        }
      }
    }

    return {
      line1: line1.substring(0, line1Limit),
      line2: line2.substring(0, line2Limit),
      line3: line3.substring(0, line3Limit),
    };
  }

  /**
   * Formats address for insurer with proper capitalization and cleanup
   * @param address - Raw address string
   * @param options - Formatting options
   * @returns Formatted address string
   */
  formatAddressForInsurer(
    address: string | null | undefined,
    options: {
      splitLines?: boolean;
      removeSpecialChars?: boolean;
      capitalizeWords?: boolean;
      maxLength?: number;
    } = {},
  ): string | AddressComponents {
    if (!address) return options.splitLines ? { line1: '', line2: '', line3: '' } : '';

    const {
      splitLines = false,
      removeSpecialChars = true,
      capitalizeWords = true,
      maxLength = 120,
    } = options;

    let formatted = address.toString().trim();

    // Remove extra spaces
    formatted = formatted.replace(/\s+/g, ' ');

    // Remove special characters if requested
    if (removeSpecialChars) {
      formatted = formatted.replace(/[^a-zA-Z0-9\s,.-]/g, '');
    }

    // Capitalize words if requested
    if (capitalizeWords) {
      formatted = formatted
        .split(' ')
        .map((word) => {
          // Keep common address abbreviations in uppercase
          if (/^(NO|ST|RD|AVE|APT|FLR)$/i.test(word)) {
            return word.toUpperCase();
          }
          return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .join(' ');
    }

    // Truncate to max length
    formatted = formatted.substring(0, maxLength);

    // Split into lines if requested
    if (splitLines) {
      return this.splitAddressLine(formatted);
    }

    return formatted;
  }
}