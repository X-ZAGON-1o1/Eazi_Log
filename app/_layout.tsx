import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../context/AuthContext';
import { StatusBar } from 'expo-status-bar';

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add-product" />
          <Stack.Screen name="stock-adjust" />
          <Stack.Screen name="product-details" />
          <Stack.Screen name="sales-entry" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="notification-settings" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="business-info" />
          <Stack.Screen name="teams-roles" />
          <Stack.Screen name="custom-permissions" />
          <Stack.Screen name="reports"/>
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="verify-reset-code"/>
          <Stack.Screen name="new-password"/>
          <Stack.Screen name="join-business"/>
          <Stack.Screen name="stock-success"/>
        </Stack>
      </AuthProvider>
    </QueryClientProvider>
  );
}