export const GRPC_SERVER_KEEPALIVE_OPTIONS = {
  http2MinTimeBetweenPingsMs: 10000,
  http2PingIntervalMs: 30000,
  http2MaxPingsWithoutData: 0,
  http2MinPingIntervalWithoutDataMs: 5000,
  keepaliveTimeoutMs: 30000,
};
const MAX_MESSAGE_LENGTH = 100 * 1024 * 1024;

export const GRPC_CLIENT_OPTIONS = {
  "grpc.keepalive_time_ms": 30000,
  "grpc.keepalive_timeout_ms": 20000,
  "grpc.keepalive_permit_without_calls": 1,
  "grpc.dns_min_time_between_resolutions_ms": 10000,
  "grpc.dns_failures_to_trigger_fallback": 1,

  "grpc.max_idle_time_ms": 300000,
  "grpc.max_connection_age_ms": 1800000,
  "grpc.max_connection_age_grace_ms": 60000,

  "grpc.initial_reconnect_backoff_ms": 1000,
  "grpc.max_reconnect_backoff_ms": 10000,
  "grpc.min_reconnect_backoff_ms": 1000,

  "grpc.http2.min_time_between_pings_ms": 10000,
  "grpc.http2.max_pings_without_data": 0,

  "grpc.max_concurrent_streams": 500,
  "grpc.max_receive_message_length": MAX_MESSAGE_LENGTH,
  "grpc.max_send_message_length": MAX_MESSAGE_LENGTH,

  "grpc.enable_retries": 1,
  "grpc.service_config": JSON.stringify({
    loadBalancingConfig: [{ round_robin: {} }],
    methodConfig: [
      {
        name: [{}],
        retryPolicy: {
          maxAttempts: 5,
          initialBackoff: "1s",
          maxBackoff: "5s",
          backoffMultiplier: 2,
          retryableStatusCodes: [
            "UNAVAILABLE",
            "RESOURCE_EXHAUSTED",
            "INTERNAL",
          ],
        },
        timeout: `${process.env.GRPC_CLIENT_TIMEOUT || "1800"}s`,
      },
    ],
  }),
};


export const GRPC_SERVER_OPTIONS = {
  "grpc.keepalive_time_ms": 30000,
  "grpc.keepalive_timeout_ms": 20000,
  "grpc.keepalive_permit_without_calls": 1,
  "grpc.max_connection_idle_ms": 300000,
  "grpc.max_connection_age_ms": 1800000,
  "grpc.max_connection_age_grace_ms": 60000,
  "grpc.http2.min_time_between_pings_ms": 10000,
  "grpc.http2.max_pings_without_data": 0,
  "grpc.max_concurrent_streams": 500,
  "grpc.max_receive_message_length": MAX_MESSAGE_LENGTH,
  "grpc.max_send_message_length": MAX_MESSAGE_LENGTH,
};
