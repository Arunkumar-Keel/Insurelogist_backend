const axios = require('axios');
const axiosRetry = require('axios-retry');
const logger = require('../logger/logger');

// Create the client
const axiosClient = axios.create({
  baseURL: process.env.BASE_API_URL || '',       // Set per service if needed
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Retry config (3 tries on network errors or 5xx)
axiosRetry(axiosClient, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) => {
    return axiosRetry.isNetworkOrIdempotentRequestError(error) || error.response?.status >= 500;
  }
});

// Add request interceptor
axiosClient.interceptors.request.use((config) => {
  // Optional: attach JWT if passed or globally available
  const token = config.token || process.env.INTERNAL_JWT;
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  // Optional: add request ID (for tracing)
  const requestId = config.requestId || generateRequestId();
  config.headers['x-request-id'] = requestId;

  logger.info(`[Axios →] ${config.method.toUpperCase()} ${config.baseURL}${config.url}`);
  return config;
}, (err) => Promise.reject(err));

// Add response interceptor
axiosClient.interceptors.response.use(
  (response) => {
    logger.info(`[Axios ←] ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    const status = error.response?.status || 'NO_RESPONSE';
    const url = error.config?.url || 'UNKNOWN_URL';

    logger.error(`[Axios ❌] ${status} @ ${url} → ${error.message}`);
    return Promise.reject(error);
  }
);

// Optional: request ID generator
function generateRequestId() {
  return `req_${Math.random().toString(36).substring(2, 12)}`;
}

module.exports = axiosClient;
