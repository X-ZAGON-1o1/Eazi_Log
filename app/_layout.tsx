import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { GlobalLoader } from "../components/GlobalLoader";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { disconnectSocket, getSocket, initSocket } from "../services/socket";
import { useLoadingStore } from "../store/useLoadingStore";

// Keep the native splash screen visible while app initializes
SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes cache validity
      retry: 1,
    },
  },
});

function NavigationStack() {
  const { user, token, isLoading, logout } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  const [hasOnboarded, setHasOnboarded] = useState<boolean | null>(null);

  // Dismiss any manual navigation loader once the new route mounts
  useEffect(() => {
    useLoadingStore.getState().endNavigation();
  }, [segments]);

  // Load and listen to onboarding state
  useEffect(() => {
    async function checkOnboarding() {
      try {
        const onboardedFlag = await AsyncStorage.getItem("has_onboarded");
        setHasOnboarded(onboardedFlag === "true");
      } catch (e) {
        setHasOnboarded(false);
      }
    }
    checkOnboarding();
  }, []);

  // 1. Enforce Onboarding & Authentication Route Protection
  useEffect(() => {
    if (isLoading || hasOnboarded === null) return;

    const segs = segments as string[];
    const currentGroup = segs[0];
    const isAuthenticated = !!token && !!user;

    // Screens that unauthenticated users are allowed to visit freely
    const allowedAuthScreens = [
      "onboarding",
      "login",
      "register",
      "forgot-password",
      "verify-reset-code",
      "new-password",
    ];

    if (!hasOnboarded) {
      // First-time users: Force them to the onboarding screen
      if (currentGroup !== "onboarding" && currentGroup !== "(auth)") {
        router.replace("/(auth)/onboarding" as any);
      }
    } else if (!isAuthenticated) {
      // Already onboarded, but not logged in:
      // Allow them if they are in the (auth) group OR any of the root-level auth screens
      if (
        currentGroup !== "(auth)" &&
        !allowedAuthScreens.includes(currentGroup)
      ) {
        router.replace("/(auth)/login" as any);
      }
    } else {
      // Logged in: Keep them out of the auth/onboarding screens
      if (
        currentGroup === "(auth)" ||
        allowedAuthScreens.includes(currentGroup)
      ) {
        router.replace("/(tabs)" as any);
      }
    }
  }, [isLoading, hasOnboarded, token, user, segments]);

  // 2. Global 401 Interceptor: Catches deleted accounts or revoked tokens across any API call
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error?.response?.status === 401) {
          await AsyncStorage.multiRemove(["auth_token", "auth_user"]);
          if (logout) {
            logout();
          }
          Alert.alert(
            "Invalid Credentials",
            "Account Login details may be incorrect or been removed from the business.",
            [
              {
                text: "OK",
                onPress: () => router.replace("/(auth)/login" as any),
              },
            ],
          );
        }
        return Promise.reject(error);
      },
    );

    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, [logout, router]);

  // 3. Real-time WebSocket Listeners
  useEffect(() => {
    if (user) {
      initSocket().then((socket) => {
        // When any employee records a sale or adjusts stock
        socket.on("inventory:updated", () => {
          queryClient.invalidateQueries({ queryKey: ["products"] });
          queryClient.invalidateQueries({ queryKey: ["reports"] });
          queryClient.invalidateQueries({ queryKey: ["reports-summary"] });
          queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
        });

        // When roles or permissions change
        socket.on("team:updated", () => {
          queryClient.invalidateQueries({ queryKey: ["team-members"] });
        });

        // Live push-style notification broadcast
        socket.on("notification:new", () => {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
        });

        // Instant forced logout when this member is purged by Admin
        socket.on("account:deleted", async (data: { userId: string }) => {
          if (String(user.id) === String(data?.userId)) {
            await AsyncStorage.multiRemove(["auth_token", "auth_user"]);
            if (logout) {
              logout();
            }
            Alert.alert(
              "Account Removed",
              "Your account has been deleted by an administrator.",
              [
                {
                  text: "OK",
                  onPress: () => router.replace("/(auth)/login" as any),
                },
              ],
            );
          }
        });
      });
    } else {
      disconnectSocket();
    }

    return () => {
      const activeSocket = getSocket();
      if (activeSocket) {
        activeSocket.off("inventory:updated");
        activeSocket.off("team:updated");
        activeSocket.off("notification:new");
        activeSocket.off("account:deleted");
      }
    };
  }, [user, logout, router]);

  if (isLoading || hasOnboarded === null) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#fff",
        }}
      >
        <ActivityIndicator size="large" color="#3752E6" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="add-product" />
      <Stack.Screen name="stock-adjust" />
      <Stack.Screen name="stock-success" />
      <Stack.Screen name="product-details" />
      <Stack.Screen name="sales-entry" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="notification-settings" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="business-info" />
      <Stack.Screen name="teams-roles" />
      <Stack.Screen name="custom-permissions" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="verify-reset-code" />
      <Stack.Screen name="new-password" />
      <Stack.Screen name="join-business" />
      <Stack.Screen name="product-activities" />
    </Stack>
  );
}

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        await new Promise((resolve) => setTimeout(resolve, 800));
      } catch (e) {
        console.warn("Splash initialization error:", e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  useEffect(() => {
    if (appIsReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NavigationStack />
        <GlobalLoader />
      </AuthProvider>
    </QueryClientProvider>
  );
}