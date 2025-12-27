// export const GRPC_CHANNEL_OPTIONS = {
//   "grpc.keepalive_time_ms": 15000,
//   "grpc.keepalive_timeout_ms": 5000,
//   "grpc.keepalive_permit_without_calls": 1,
//   "grpc.initial_reconnect_backoff_ms": 1000,
//   "grpc.max_reconnect_backoff_ms": 2000,
//   "grpc.dns_min_time_between_resolutions_ms": 1000,
//   "grpc.max_connection_idle_ms": 600000,
//   "grpc.max_send_message_length": -1,
//   "grpc.max_receive_message_length": -1,
// };

export const GRPC_CHANNEL_OPTIONS = {

  "grpc.keepalive_time_ms": 30000,
  "grpc.keepalive_timeout_ms": 10000,
  "grpc.keepalive_permit_without_calls": true,
  "grpc.http2.max_pings_without_data": 0,
  "grpc.http2.min_time_between_pings_ms": 10000,
  "grpc.max_idle_time_ms": 300000,
  "grpc.max_connection_age_ms": 600000,
  "grpc.max_connection_age_grace_ms": 30000,
  "grpc.max_concurrent_streams": 100,
  "grpc.max_receive_message_length": 4 * 1024 * 1024,
  "grpc.max_send_message_length": 4 * 1024 * 1024,
  "grpc.enable_retries": 1,
  // "grpc.service_config": JSON.stringify({
  //   loadBalancingPolicy: "round_robin",
  //   methodConfig: [
  //     {
  //       name: [{ service: "" }],
  //       waitForReady: true,
  //       retryPolicy: {
  //         maxAttempts: 5,
  //         initialBackoff: "100ms",
  //         maxBackoff: "10s",
  //         backoffMultiplier: 2,
  //         retryableStatusCodes: [
  //           "UNAVAILABLE",
  //           "RESOURCE_EXHAUSTED",
  //           "INTERNAL",
  //           "DEADLINE_EXCEEDED",
  //         ],
  //       },
  //     },
  //   ],
  // }),
};

export const GRPC_SERVER_KEEPALIVE_OPTIONS = {
  http2MinTimeBetweenPingsMs: 10000,
  http2PingIntervalMs: 30000,
  http2MaxPingsWithoutData: 0,
  http2MinPingIntervalWithoutDataMs: 5000,
  keepaliveTimeoutMs: 10000,
};