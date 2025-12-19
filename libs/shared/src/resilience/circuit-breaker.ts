import { Logger } from "@nestjs/common";

export class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime?: number;
  private successCount = 0;
  private readonly config: {
    failureThreshold: number;
    resetTimeout: number;
    halfOpenMaxAttempts: number;
  };

  constructor(config: { failureThreshold: number; resetTimeout: number; halfOpenMaxAttempts?: number }) {
    this.config = {
      ...config,
      halfOpenMaxAttempts: config.halfOpenMaxAttempts || 2
    };
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime! >= this.config.resetTimeout) {
        Logger.log('Circuit breaker transitioning to HALF_OPEN', 'CircuitBreaker');
        this.state = 'HALF_OPEN';
        this.successCount = 0;
      } else {
        throw new Error(
          `Circuit breaker is OPEN. Service unavailable. Retry after ${
            Math.ceil((this.config.resetTimeout - (Date.now() - this.lastFailureTime!)) / 1000)
          } seconds`
        );
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;

    if (this.state === 'HALF_OPEN') {
      this.successCount++;
      Logger.log(
        `Circuit breaker HALF_OPEN success count: ${this.successCount}/${this.config.halfOpenMaxAttempts}`,
        'CircuitBreaker'
      );
      
      if (this.successCount >= this.config.halfOpenMaxAttempts) {
        Logger.log('Circuit breaker transitioning to CLOSED', 'CircuitBreaker');
        this.state = 'CLOSED';
        this.successCount = 0;
      }
    }
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === 'HALF_OPEN') {
      Logger.warn('Circuit breaker HALF_OPEN attempt failed, reopening', 'CircuitBreaker');
      this.state = 'OPEN';
    } else if (this.failureCount >= this.config.failureThreshold) {
      Logger.warn(
        `Circuit breaker threshold reached (${this.failureCount}/${this.config.failureThreshold}), opening circuit`,
        'CircuitBreaker'
      );
      this.state = 'OPEN';
    }
  }

  getState(): 'CLOSED' | 'OPEN' | 'HALF_OPEN' {
    return this.state;
  }

  getStats() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      lastFailureTime: this.lastFailureTime
    };
  }

  reset(): void {
    this.state = 'CLOSED';
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = undefined;
    Logger.log('Circuit breaker manually reset', 'CircuitBreaker');
  }
}
