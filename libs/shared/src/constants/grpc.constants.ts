export const GRPC_CHANNEL_OPTIONS = {

  "grpc.keepalive_time_ms": 10000,
  "grpc.keepalive_timeout_ms": 5000,
  "grpc.keepalive_permit_without_calls": 1,
  "grpc.http2.max_pings_without_data": 0,
  "grpc.http2.min_time_between_pings_ms": 10000,
  "grpc.max_idle_time_ms": 300000,
  "grpc.max_connection_age_ms": 600000,
  "grpc.max_connection_age_grace_ms": 30000,
  "grpc.max_concurrent_streams": 100,
  "grpc.max_receive_message_length": 4 * 1024 * 1024,
  "grpc.max_send_message_length": 4 * 1024 * 1024,
  "grpc.enable_retries": 1
};

export const GRPC_SERVER_KEEPALIVE_OPTIONS = {
  http2MinTimeBetweenPingsMs: 10000,
  http2PingIntervalMs: 30000,
  http2MaxPingsWithoutData: 0,
  http2MinPingIntervalWithoutDataMs: 5000,
  keepaliveTimeoutMs: 10000,
};

export const GRPC_CLIENT_OPTIONS = {
  // -------------------------------------------------------------------------
  // KEEPALIVE SETTINGS - Keeps connections alive and detects dead connections
  // -------------------------------------------------------------------------
  "grpc.keepalive_time_ms": 10000, // Send keepalive ping every 10 seconds
  "grpc.keepalive_timeout_ms": 5000, // Wait 5 seconds for ping response
  "grpc.keepalive_permit_without_calls": 1, // Allow keepalive pings even without active RPCs

  // -------------------------------------------------------------------------
  // DNS RESOLUTION - CRITICAL FOR DOCKER (This is the main fix!)
  // -------------------------------------------------------------------------
  "grpc.dns_min_time_between_resolutions_ms": 10000, // Refresh DNS every 10 seconds minimum

  // -------------------------------------------------------------------------
  // RECONNECTION SETTINGS - How to reconnect after connection loss
  // -------------------------------------------------------------------------
  "grpc.initial_reconnect_backoff_ms": 1000, // Start with 1 second backoff
  "grpc.max_reconnect_backoff_ms": 10000, // Max 10 seconds between reconnect attempts
  "grpc.min_reconnect_backoff_ms": 1000, // Minimum 1 second between attempts

  // -------------------------------------------------------------------------
  // RETRY POLICY - Automatically retry failed calls
  // -------------------------------------------------------------------------
  "grpc.enable_retries": 1,
  "grpc.service_config": JSON.stringify({
    loadBalancingConfig: [{ round_robin: {} }],
    methodConfig: [
      {
        name: [{}], // Apply to all methods
        retryPolicy: {
          maxAttempts: 3,
          initialBackoff: "0.1s",
          maxBackoff: "1s",
          backoffMultiplier: 2,
          retryableStatusCodes: ["UNAVAILABLE", "UNKNOWN"],
        },
        timeout: "30s", // 30 second timeout per call
      },
    ],
  }),
};


export const GRPC_SERVER_OPTIONS = {
  // -------------------------------------------------------------------------
  // KEEPALIVE SETTINGS - Server responds to client keepalive
  // -------------------------------------------------------------------------
  "grpc.keepalive_time_ms": 10000,
  "grpc.keepalive_timeout_ms": 5000,
  "grpc.keepalive_permit_without_calls": 1,

  // -------------------------------------------------------------------------
  // CONNECTION AGE - Force clients to reconnect periodically (refreshes DNS)
  // -------------------------------------------------------------------------
  "grpc.max_connection_idle_ms": 60000, // Close idle connections after 60 seconds
  "grpc.max_connection_age_ms": 300000, // Force reconnect after 5 minutes
  "grpc.max_connection_age_grace_ms": 5000, // Grace period for ongoing RPCs
};
