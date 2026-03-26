import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
  Inject,
} from "@nestjs/common";
import * as net from "net";

export const GRPC_HEALTH_OPTIONS = "GRPC_HEALTH_OPTIONS";

export interface GrpcHealthOptions {
  /** The gRPC port this service should be listening on */
  port: number;
  /** Service name for logging */
  serviceName: string;
  /** How often to check (ms). Default: 30000 (30s) */
  checkIntervalMs?: number;
  /** Max consecutive failures before killing the process. Default: 3 */
  maxFailures?: number;
  /** Connection timeout for each check (ms). Default: 5000 */
  timeoutMs?: number;
  /** Delay before first check to allow startup (ms). Default: 60000 */
  initialDelayMs?: number;
}

@Injectable()
export class GrpcHealthService implements OnModuleInit, OnModuleDestroy {
  private readonly logger: Logger;
  private intervalHandle: NodeJS.Timeout | null = null;
  private consecutiveFailures = 0;
  private readonly port: number;
  private readonly serviceName: string;
  private readonly checkIntervalMs: number;
  private readonly maxFailures: number;
  private readonly timeoutMs: number;
  private readonly initialDelayMs: number;

  constructor(@Inject(GRPC_HEALTH_OPTIONS) options: GrpcHealthOptions) {
    this.port = options.port;
    this.serviceName = options.serviceName;
    this.checkIntervalMs = options.checkIntervalMs ?? 30000;
    this.maxFailures = options.maxFailures ?? 3;
    this.timeoutMs = options.timeoutMs ?? 5000;
    this.initialDelayMs = options.initialDelayMs ?? 60000;
    this.logger = new Logger(`GrpcHealth:${this.serviceName}`);
  }

  onModuleInit() {
    this.logger.log(
      `Starting gRPC health monitor on port ${this.port} ` +
        `(check every ${this.checkIntervalMs}ms, max ${this.maxFailures} failures, ` +
        `initial delay ${this.initialDelayMs}ms)`,
    );

    setTimeout(() => {
      this.intervalHandle = setInterval(() => {
        this.checkGrpcPort();
      }, this.checkIntervalMs);
    }, this.initialDelayMs);
  }

  onModuleDestroy() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  private checkGrpcPort(): void {
    const socket = new net.Socket();
    let settled = false;

    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        socket.destroy();
        this.onCheckFailed("Connection timed out");
      }
    }, this.timeoutMs);

    socket.connect(this.port, "localhost", () => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        socket.destroy();
        this.onCheckPassed();
      }
    });

    socket.on("error", (err: Error) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        socket.destroy();
        this.onCheckFailed(err.message);
      }
    });
  }

  private onCheckPassed(): void {
    if (this.consecutiveFailures > 0) {
      this.logger.log(
        `gRPC port ${this.port} recovered after ${this.consecutiveFailures} failure(s)`,
      );
    }
    this.consecutiveFailures = 0;
  }

  private onCheckFailed(reason: string): void {
    this.consecutiveFailures++;
    this.logger.warn(
      `gRPC port ${this.port} check FAILED (${this.consecutiveFailures}/${this.maxFailures}): ${reason}`,
    );

    if (this.consecutiveFailures >= this.maxFailures) {
      this.logger.error(
        `gRPC server on port ${this.port} is DEAD after ${this.maxFailures} consecutive failures. ` +
          `Killing process so Docker can restart the container.`,
      );
      process.exit(1);
    }
  }
}
