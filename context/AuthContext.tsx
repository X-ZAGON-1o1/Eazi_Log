import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

export type UserRole = "Owner" | "Manager" | "Attendant";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  businessId?: string;
  businessName?: string;
  profilePicture?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
    forceLogin?: boolean,
  ) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    businessName?: string;
    imageUri?: string;
  }) => Promise<void>;
  updateUser: (updatedFields: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const toApiRole = (role: UserRole): string => {
  if (role === "Owner") return "Admin";
  if (role === "Attendant") return "Staff";
  return "Manager";
};

const fromApiRole = (role?: string): UserRole => {
  const normalized = (role || "").toLowerCase();
  if (normalized === "admin" || normalized === "owner") return "Owner";
  if (normalized === "staff" || normalized === "attendant") return "Attendant";
  return "Manager";
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setApiAuthHeader = (authToken: string | null) => {
    if (authToken) {
      api.defaults.headers.common["Authorization"] = `Bearer ${authToken}`;
    } else {
      delete api.defaults.headers.common["Authorization"];
    }
  };

  useEffect(() => {
    const loadSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem("auth_token");
        const storedUser = await AsyncStorage.getItem("auth_user");

        if (storedToken && storedUser) {
          setToken(storedToken);
          setApiAuthHeader(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.error("Failed to restore session:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSession();
  }, []);

  const saveAuthData = async (newToken: string, rawUser: any) => {
    if (!rawUser) {
      console.warn("saveAuthData received no user object.");
      return;
    }

    const formattedUser: User = {
      id: String(rawUser._id || rawUser.id || "unknown_id"),
      name: rawUser.name || "User",
      email: rawUser.email || "",
      phone: rawUser.phone || "",
      role: fromApiRole(rawUser.role),
      businessId: rawUser.businessId || String(rawUser._id || rawUser.id),
      businessName: rawUser.businessName || "",
      profilePicture: rawUser.profilePicture || rawUser.avatar,
    };

    setToken(newToken);
    setApiAuthHeader(newToken);
    setUser(formattedUser);

    await AsyncStorage.setItem("auth_token", newToken);
    await AsyncStorage.setItem("auth_user", JSON.stringify(formattedUser));
  };

  const updateUser = async (updatedFields: Partial<User>) => {
    if (!user) return;
    const nextUser: User = { ...user, ...updatedFields };
    setUser(nextUser);
    await AsyncStorage.setItem("auth_user", JSON.stringify(nextUser));
  };

  const login = async (
    email: string,
    password: string,
    forceLogin: boolean = false,
  ) => {
    const cleanEmail = email.trim().toLowerCase();

    // Clear React Query cache so previous account state never bleeds
    queryClient.clear();

    try {
      const response = await api.post("/api/auth/login", {
        email: cleanEmail,
        password,
        forceLogin,
      });

      const resData = response.data;
      const jwtToken =
        resData?.token || resData?.data?.token || resData?.accessToken;
      const userData = resData?.user || resData?.data?.user || resData?.data;

      if (!jwtToken) {
        throw new Error(
          resData?.message || "Invalid credentials or login failed.",
        );
      }

      await saveAuthData(jwtToken, userData);
    } catch (err: any) {
      // Extract backend error message cleanly
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please check your network and credentials.";

      const customError: any = new Error(errorMessage);
      customError.response = err?.response;
      customError.code = err?.response?.data?.code;
      throw customError;
    }
  };

  const register = async ({
    name,
    email,
    password,
    role,
    phone,
    businessName,
    imageUri,
  }: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    businessName?: string;
    imageUri?: string;
  }) => {
    queryClient.clear();

    let response;

    if (imageUri) {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("email", email.trim().toLowerCase());
      formData.append("password", password);
      formData.append("role", toApiRole(role));
      if (phone) formData.append("phone", phone.trim());
      if (businessName) formData.append("businessName", businessName.trim());

      const filename = imageUri.split("/").pop() || "profile.jpg";
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : "image/jpeg";

      formData.append("profilePicture", {
        uri: imageUri,
        name: filename,
        type,
      } as any);

      response = await api.post("/api/auth/register", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    } else {
      response = await api.post("/api/auth/register", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: toApiRole(role),
        phone: phone ? phone.trim() : undefined,
        businessName: businessName ? businessName.trim() : undefined,
      });
    }

    const {
      token: returnedToken,
      user: returnedUser,
      data,
    } = response.data || {};
    const jwtToken = returnedToken || data?.token;
    const userData = returnedUser || data?.user || data;

    if (jwtToken && userData) {
      await saveAuthData(jwtToken, userData);
    }
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout").catch(() => {});

      queryClient.clear();

      const allKeys = await AsyncStorage.getAllKeys();
      const authAndBizKeys = allKeys.filter(
        (k) =>
          k.startsWith("stockwise_business_") ||
          k === "auth_token" ||
          k === "auth_user" ||
          k === "stockwise_business_info",
      );
      if (authAndBizKeys.length > 0) {
        await AsyncStorage.multiRemove(authAndBizKeys);
      }

      setApiAuthHeader(null);
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      await AsyncStorage.multiRemove(["auth_token", "auth_user"]);
      setUser(null);
      setToken(null);
      router.replace("/(auth)/login");
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, register, updateUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
