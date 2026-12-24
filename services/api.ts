import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { router } from "expo-router";
import { useLoadingStore } from "../store/useLoadingStore";

// Clean base URL without trailing slashes
export const BASE_URL = "https://eazi-log-backend.onrender.com";

// Optional flag so you can silence the loader on background requests if needed
declare module "axios" {
  export interface AxiosRequestConfig {
    skipLoader?: boolean;
  }
}

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Request Interceptor: Start loader & safely attach auth token
api.interceptors.request.use(
  async (config) => {
    if (!config.skipLoader) {
      useLoadingStore.getState().startRequest();
    }

    try {
      const token = await AsyncStorage.getItem("auth_token");
      // Only set Authorization header if token is a valid non-empty string
      if (token && token !== "undefined" && token !== "null") {
        config.headers.Authorization = `Bearer ${token}`;
      } else if (config.headers?.Authorization) {
        delete config.headers.Authorization;
      }
    } catch (e) {
      console.warn("Failed to retrieve token from storage", e);
    }
    return config;
  },
  (error) => {
    useLoadingStore.getState().endRequest();
    return Promise.reject(error);
  },
);

// Response Interceptor: Stop loader & handle session expiration
api.interceptors.response.use(
  (response) => {
    if (!response.config.skipLoader) {
      useLoadingStore.getState().endRequest();
    }
    return response;
  },
  async (error) => {
    if (!error.config?.skipLoader) {
      useLoadingStore.getState().endRequest();
    }

    const originalRequest = error.config;
    const url = originalRequest?.url || "";
    const isAuthRoute =
      url.includes("/api/auth/login") || url.includes("/api/auth/register");

    // Do NOT redirect or clear storage if the 401 occurred during a login or register attempt
    if (error.response?.status === 401 && !isAuthRoute) {
      await AsyncStorage.removeItem("auth_token");
      await AsyncStorage.removeItem("auth_user");
      router.replace("/(auth)/login" as any);
    }

    return Promise.reject(error);
  },
);