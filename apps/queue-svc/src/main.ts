process.on("unhandledRejection", (reason: unknown): void => {
  console.error("[QUEUE_SERVICE] UNHANDLED REJECTION", reason);
});

process.on("uncaughtException", (error: Error): void => {
  console.error("[QUEUE_SERVICE] UNCAUGHT EXCEPTION", error);
});

import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { INestMicroservice, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IRabbitMQConfig } from './core/interfaces';
import { QueueServiceModule } from './queue-svc.module';

interface QueueConnectionOptions {
  readonly urls: string[];
  readonly queue: string;
  readonly queueOptions: {
    readonly durable: boolean;
  };
  readonly noAck: boolean;
  readonly prefetchCount: number;
  readonly socketOptions: {
    readonly heartbeatIntervalInSeconds: number;
    readonly reconnectTimeInSeconds: number;
  };
}

async function bootstrap(): Promise<void> {
  const logger: Logger = new Logger('QueueService');

  try {
    // Create application context to access config
    const appContext = await NestFactory.createApplicationContext(QueueServiceModule, {
      logger: ["error", "warn"],
    });
    const configService: ConfigService = appContext.get(ConfigService);

    // Get RabbitMQ configuration
    const rmqConfig: IRabbitMQConfig = getRabbitMQConfig(configService);
    const rmqUrl: string = buildRabbitMQUrl(rmqConfig);

    logger.log(`🔗 Connecting to RabbitMQ: ${rmqConfig.host}:${rmqConfig.port}`);

    // ✅ Get queue configuration with proper type parsing
    const primaryQueue: string = configService.get<string>('QUEUE_PRIMARY', 'workflow_step_queue');
    const prefetchCountStr: string = configService.get<string>('QUEUE_PREFETCH_COUNT', '10');
    const prefetchCount: number = parseInt(prefetchCountStr, 10);
    const durableStr: string = configService.get<string>('QUEUE_DURABLE', 'true');
    const isDurable: boolean = durableStr === 'true';

    // ✅ Validate prefetchCount is a valid number
    if (isNaN(prefetchCount) || prefetchCount < 1) {
      throw new Error(
        `Invalid QUEUE_PREFETCH_COUNT: "${prefetchCountStr}" - must be a positive number`
      );
    }

    logger.log(`📋 Primary queue: ${primaryQueue}`);
    logger.log(`⚙️  Prefetch count: ${prefetchCount} (type: ${typeof prefetchCount})`);
    logger.log(`💾 Durable: ${isDurable}`);

    // Create single microservice that will handle ALL queue patterns
    const app: INestMicroservice = await NestFactory.createMicroservice<MicroserviceOptions>(
      QueueServiceModule,
      {
        logger: ["error", "warn"],
        transport: Transport.RMQ,
        options: {
          urls: [rmqUrl],
          queue: primaryQueue,
          queueOptions: {
            durable: isDurable,
          },
          noAck: false, // ✅ Manual acknowledgment for consumer
          prefetchCount: prefetchCount, // ✅ Now guaranteed to be a number
          socketOptions: {
            heartbeatIntervalInSeconds: 60,
            reconnectTimeInSeconds: 5,
          },
        } as QueueConnectionOptions,
      },
    );

    // Start the microservice
    await app.listen();

    logger.log(`✅ Queue Service started successfully`);
    logger.log(`📡 Listening on queue: ${primaryQueue}`);
    logger.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);

    // Cleanup context
    await appContext.close();

    // Log startup summary
    logStartupSummary(primaryQueue, prefetchCount, logger);

  } catch (error) {
    logger.error('💥 Failed to start Queue Service', error);
    logger.error('Error details:', error instanceof Error ? error.stack : error);
    process.exit(1);
  }
}

/**
 * Get RabbitMQ configuration from environment
 * ✅ All values properly parsed to correct types
 */
function getRabbitMQConfig(configService: ConfigService): IRabbitMQConfig {
  const portStr: string = configService.get<string>('RMQ_PORT', '5672');
  const heartbeatStr: string = configService.get<string>('RMQ_HEARTBEAT', '60');
  const timeoutStr: string = configService.get<string>('RMQ_CONNECTION_TIMEOUT', '10000');

  return {
    host: configService.get<string>('RMQ_HOST', 'localhost'),
    port: parseInt(portStr, 10),
    user: configService.get<string>('RMQ_USER', 'guest'),
    password: configService.get<string>('RMQ_PASSWORD', 'guest'),
    vhost: configService.get<string>('RMQ_VHOST', '/'),
    heartbeat: parseInt(heartbeatStr, 10),
    connectionTimeout: parseInt(timeoutStr, 10),
  };
}

/**
 * Build RabbitMQ connection URL
 */
function buildRabbitMQUrl(config: IRabbitMQConfig): string {
  const vhost: string = config.vhost && config.vhost !== '/'
    ? `/${encodeURIComponent(config.vhost)}`
    : '';

  return `amqp://${config.user}:${config.password}@${config.host}:${config.port}${vhost}`;
}

/**
 * Log startup summary
 */
function logStartupSummary(queue: string, prefetch: number, logger: Logger): void {
  logger.log('═══════════════════════════════════════════════════════');
  logger.log('  Queue Service Started Successfully');
  logger.log('═══════════════════════════════════════════════════════');
  logger.log(`  Queue: ${queue}`);
  logger.log(`  Prefetch: ${prefetch}`);
  logger.log(`  Status: Ready to process workflow steps`);
  logger.log('═══════════════════════════════════════════════════════');
}

bootstrap();