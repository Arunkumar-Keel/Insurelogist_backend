import { IQueueConfig, IQueueHandler } from "../interfaces";

export type QueueConfigMap = Map<string, IQueueConfig>;
export type HandlerMap = Map<string, IQueueHandler>;
export type MessageProcessor<T = any> = (data: T) => Promise<void>;

export type QueueOptions = {
  durable?: boolean;
  exclusive?: boolean;
  autoDelete?: boolean;
  arguments?: Record<string, any>;
};

export type RabbitMQConnectionOptions = {
  urls: string[];
  heartbeatIntervalInSeconds?: number;
  reconnectTimeInSeconds?: number;
  timeout?: number;
};