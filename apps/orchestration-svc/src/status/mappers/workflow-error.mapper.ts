import { Injectable } from '@nestjs/common';

export enum WorkflowErrorCode {
  // API Errors
  API_TIMEOUT = 'API_TIMEOUT',
  API_CONNECTION_FAILED = 'API_CONNECTION_FAILED',
  API_INVALID_RESPONSE = 'API_INVALID_RESPONSE',
  API_AUTHENTICATION_FAILED = 'API_AUTHENTICATION_FAILED',
  API_RATE_LIMIT_EXCEEDED = 'API_RATE_LIMIT_EXCEEDED',
  
  // Validation Errors
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  SCHEMA_VALIDATION_FAILED = 'SCHEMA_VALIDATION_FAILED',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',
  INVALID_DATA_FORMAT = 'INVALID_DATA_FORMAT',
  
  // Business Logic Errors
  BUSINESS_RULE_VIOLATION = 'BUSINESS_RULE_VIOLATION',
  INSUFFICIENT_DATA = 'INSUFFICIENT_DATA',
  DUPLICATE_REQUEST = 'DUPLICATE_REQUEST',
  QUOTE_EXPIRED = 'QUOTE_EXPIRED',
  POLICY_NOT_FOUND = 'POLICY_NOT_FOUND',
  
  // Workflow Errors
  DEPENDENCY_FAILED = 'DEPENDENCY_FAILED',
  STEP_TIMEOUT = 'STEP_TIMEOUT',
  MAX_RETRY_EXCEEDED = 'MAX_RETRY_EXCEEDED',
  PARALLEL_STEP_FAILED = 'PARALLEL_STEP_FAILED',
  
  // System Errors
  DATABASE_ERROR = 'DATABASE_ERROR',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR',
  
  // Generic
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

interface ErrorMapping {
  userMessage: string;
  category: 'technical' | 'business' | 'validation' | 'system';
  severity: 'low' | 'medium' | 'high' | 'critical';
}

@Injectable()
export class WorkflowErrorMapper {
  private readonly errorMappings: Record<WorkflowErrorCode, ErrorMapping> = {
    // API Errors
    [WorkflowErrorCode.API_TIMEOUT]: {
      userMessage: 'The insurance provider is taking longer than expected to respond. Please try again in a few moments.',
      category: 'technical',
      severity: 'medium',
    },
    [WorkflowErrorCode.API_CONNECTION_FAILED]: {
      userMessage: 'Unable to connect to the insurance provider. Please try again later.',
      category: 'technical',
      severity: 'high',
    },
    [WorkflowErrorCode.API_INVALID_RESPONSE]: {
      userMessage: 'Received an unexpected response from the insurance provider. Our team has been notified.',
      category: 'technical',
      severity: 'high',
    },
    [WorkflowErrorCode.API_AUTHENTICATION_FAILED]: {
      userMessage: 'Authentication with the insurance provider failed. Please contact support.',
      category: 'technical',
      severity: 'critical',
    },
    [WorkflowErrorCode.API_RATE_LIMIT_EXCEEDED]: {
      userMessage: 'Too many requests to the insurance provider. Please try again in a few minutes.',
      category: 'technical',
      severity: 'medium',
    },
    
    // Validation Errors
    [WorkflowErrorCode.VALIDATION_FAILED]: {
      userMessage: 'Some information provided is invalid. Please check your details and try again.',
      category: 'validation',
      severity: 'low',
    },
    [WorkflowErrorCode.SCHEMA_VALIDATION_FAILED]: {
      userMessage: 'The data format is not compatible with the insurance provider requirements.',
      category: 'validation',
      severity: 'medium',
    },
    [WorkflowErrorCode.MISSING_REQUIRED_FIELD]: {
      userMessage: 'Required information is missing. Please provide all mandatory details.',
      category: 'validation',
      severity: 'low',
    },
    [WorkflowErrorCode.INVALID_DATA_FORMAT]: {
      userMessage: 'The format of some information is incorrect. Please review and correct.',
      category: 'validation',
      severity: 'low',
    },
    
    // Business Logic Errors
    [WorkflowErrorCode.BUSINESS_RULE_VIOLATION]: {
      userMessage: 'This request violates business rules. Please review the requirements.',
      category: 'business',
      severity: 'medium',
    },
    [WorkflowErrorCode.INSUFFICIENT_DATA]: {
      userMessage: 'Additional information is required to process your request.',
      category: 'business',
      severity: 'low',
    },
    [WorkflowErrorCode.DUPLICATE_REQUEST]: {
      userMessage: 'A similar request has already been processed. Please check existing records.',
      category: 'business',
      severity: 'low',
    },
    [WorkflowErrorCode.QUOTE_EXPIRED]: {
      userMessage: 'This quote has expired. Please request a new quote.',
      category: 'business',
      severity: 'low',
    },
    [WorkflowErrorCode.POLICY_NOT_FOUND]: {
      userMessage: 'The requested policy could not be found. Please verify the policy details.',
      category: 'business',
      severity: 'medium',
    },
    
    // Workflow Errors
    [WorkflowErrorCode.DEPENDENCY_FAILED]: {
      userMessage: 'A required step in the process failed. Please try again.',
      category: 'system',
      severity: 'medium',
    },
    [WorkflowErrorCode.STEP_TIMEOUT]: {
      userMessage: 'A processing step took too long to complete. Please try again.',
      category: 'system',
      severity: 'medium',
    },
    [WorkflowErrorCode.MAX_RETRY_EXCEEDED]: {
      userMessage: 'Multiple attempts to process your request have failed. Please contact support.',
      category: 'system',
      severity: 'high',
    },
    [WorkflowErrorCode.PARALLEL_STEP_FAILED]: {
      userMessage: 'One or more parallel operations failed. Please try again.',
      category: 'system',
      severity: 'medium',
    },
    
    // System Errors
    [WorkflowErrorCode.DATABASE_ERROR]: {
      userMessage: 'A database error occurred. Our team has been notified. Please try again later.',
      category: 'system',
      severity: 'critical',
    },
    [WorkflowErrorCode.INTERNAL_SERVER_ERROR]: {
      userMessage: 'An internal error occurred. Our team has been notified. Please try again later.',
      category: 'system',
      severity: 'critical',
    },
    [WorkflowErrorCode.SERVICE_UNAVAILABLE]: {
      userMessage: 'The service is temporarily unavailable. Please try again later.',
      category: 'system',
      severity: 'high',
    },
    [WorkflowErrorCode.CONFIGURATION_ERROR]: {
      userMessage: 'A configuration error was detected. Please contact support.',
      category: 'system',
      severity: 'critical',
    },
    
    // Generic
    [WorkflowErrorCode.UNKNOWN_ERROR]: {
      userMessage: 'An unexpected error occurred. Please try again or contact support if the issue persists.',
      category: 'system',
      severity: 'medium',
    },
  };

  /**
   * Maps error code to user-friendly message
   */
  getUserFriendlyMessage(errorCode: string): string {
    const code = errorCode as WorkflowErrorCode;
    return this.errorMappings[code]?.userMessage || this.errorMappings[WorkflowErrorCode.UNKNOWN_ERROR].userMessage;
  }

  /**
   * Extracts error code from error message or classifies based on keywords
   */
  extractErrorCode(errorMessage: string): WorkflowErrorCode {
    const lowerMessage = errorMessage.toLowerCase();

    // API related
    if (lowerMessage.includes('timeout') || lowerMessage.includes('timed out')) {
      return WorkflowErrorCode.API_TIMEOUT;
    }
    if (lowerMessage.includes('connection') || lowerMessage.includes('network')) {
      return WorkflowErrorCode.API_CONNECTION_FAILED;
    }
    if (lowerMessage.includes('authentication') || lowerMessage.includes('auth')) {
      return WorkflowErrorCode.API_AUTHENTICATION_FAILED;
    }
    if (lowerMessage.includes('rate limit')) {
      return WorkflowErrorCode.API_RATE_LIMIT_EXCEEDED;
    }

    // Validation related
    if (lowerMessage.includes('validation') || lowerMessage.includes('invalid')) {
      return WorkflowErrorCode.VALIDATION_FAILED;
    }
    if (lowerMessage.includes('required') || lowerMessage.includes('missing')) {
      return WorkflowErrorCode.MISSING_REQUIRED_FIELD;
    }
    if (lowerMessage.includes('schema')) {
      return WorkflowErrorCode.SCHEMA_VALIDATION_FAILED;
    }

    // Business logic
    if (lowerMessage.includes('expired')) {
      return WorkflowErrorCode.QUOTE_EXPIRED;
    }
    if (lowerMessage.includes('duplicate')) {
      return WorkflowErrorCode.DUPLICATE_REQUEST;
    }
    if (lowerMessage.includes('not found')) {
      return WorkflowErrorCode.POLICY_NOT_FOUND;
    }

    // Workflow related
    if (lowerMessage.includes('dependency')) {
      return WorkflowErrorCode.DEPENDENCY_FAILED;
    }
    if (lowerMessage.includes('retry')) {
      return WorkflowErrorCode.MAX_RETRY_EXCEEDED;
    }

    // System errors
    if (lowerMessage.includes('database') || lowerMessage.includes('db')) {
      return WorkflowErrorCode.DATABASE_ERROR;
    }
    if (lowerMessage.includes('unavailable')) {
      return WorkflowErrorCode.SERVICE_UNAVAILABLE;
    }

    return WorkflowErrorCode.UNKNOWN_ERROR;
  }

  /**
   * Gets error metadata
   */
  getErrorMetadata(errorCode: WorkflowErrorCode) {
    return this.errorMappings[errorCode] || this.errorMappings[WorkflowErrorCode.UNKNOWN_ERROR];
  }
}