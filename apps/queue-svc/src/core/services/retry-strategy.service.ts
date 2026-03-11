import { Injectable, Logger } from '@nestjs/common';
import { RetryStrategy } from '../enums/queue-status.enum';
import type { IRetryConfig } from '../interfaces';

@Injectable()
export class RetryStrategyService {
  private readonly logger: Logger = new Logger(RetryStrategyService.name);

  constructor(private readonly retryConfig: IRetryConfig) {}

  /**
   * Calculate delay for next retry attempt
   */
  calculateRetryDelay(currentRetry: number): number {
    switch (this.retryConfig.retryStrategy) {
      case RetryStrategy.LINEAR:
        return this.calculateLinearDelay(currentRetry);
      
      case RetryStrategy.EXPONENTIAL:
        return this.calculateExponentialDelay(currentRetry);
      
      case RetryStrategy.FIBONACCI:
        return this.calculateFibonacciDelay(currentRetry);
      
      default:
        this.logger.warn(`Unknown retry strategy: ${this.retryConfig.retryStrategy}. Using linear.`);
        return this.calculateLinearDelay(currentRetry);
    }
  }

  /**
   * Check if should retry based on configuration
   */
  shouldRetry(currentRetry: number, error?: Error): boolean {
    if (currentRetry >= this.retryConfig.maxRetries) {
      return false;
    }

    // Check if error is retryable
    if (error && this.isNonRetryableError(error)) {
      return false;
    }

    return true;
  }

  /**
   * Calculate linear delay
   */
  private calculateLinearDelay(currentRetry: number): number {
    const delay: number = this.retryConfig.retryDelay * (currentRetry + 1);
    return Math.min(delay, this.retryConfig.maxRetryDelay);
  }

  /**
   * Calculate exponential backoff delay
   */
  private calculateExponentialDelay(currentRetry: number): number {
    const delay: number = 
      this.retryConfig.retryDelay * 
      Math.pow(this.retryConfig.backoffMultiplier, currentRetry);
    
    return Math.min(delay, this.retryConfig.maxRetryDelay);
  }

  /**
   * Calculate Fibonacci sequence delay
   */
  private calculateFibonacciDelay(currentRetry: number): number {
    const fibNumber: number = this.fibonacci(currentRetry + 1);
    const delay: number = this.retryConfig.retryDelay * fibNumber;
    
    return Math.min(delay, this.retryConfig.maxRetryDelay);
  }

  /**
   * Calculate Fibonacci number
   */
  private fibonacci(n: number): number {
    if (n <= 1) return 1;
    
    let prev: number = 1;
    let current: number = 1;
    
    for (let i: number = 2; i <= n; i++) {
      const temp: number = current;
      current = prev + current;
      prev = temp;
    }
    
    return current;
  }

  /**
   * Check if error is non-retryable
   */
  private isNonRetryableError(error: Error): boolean {
    const nonRetryableErrors: string[] = [
      'ValidationError',
      'AuthenticationError',
      'AuthorizationError',
      'InvalidMessageException',
    ];

    return nonRetryableErrors.some((errorType: string) => 
      error.name === errorType || error.message.includes(errorType)
    );
  }
}