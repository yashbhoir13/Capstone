import axios from "axios";

// For Android emulator use 10.0.2.2, for iOS simulator localhost can work.
export const API_BASE_URL = "http://10.0.2.2:8000";
export const API_KEY = "sports-secret-123";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const nextConfig = { ...config };
  nextConfig.headers = nextConfig.headers || {};
  nextConfig.headers["x-api-key"] = API_KEY;
  return nextConfig;
});
