export const GRPC_CHANNEL_OPTIONS = {  
  "grpc.keepalive_time_ms": 15000,
  "grpc.keepalive_timeout_ms": 5000,
  "grpc.keepalive_permit_without_calls": 1,  
  "grpc.initial_reconnect_backoff_ms": 1000,
  "grpc.max_reconnect_backoff_ms": 2000,  
  "grpc.dns_min_time_between_resolutions_ms": 1000, 
  "grpc.max_connection_idle_ms": 600000, 
  "grpc.max_send_message_length": -1,
  "grpc.max_receive_message_length": -1,
};
