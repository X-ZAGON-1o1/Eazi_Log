// context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { jwtDecode } from 'jwt-decode';
import { api } from '../services/api';
import { User, UserRole } from '../types/inventory';

interface DecodedToken {
  id: string;
  role: UserRole;
  exp: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    try {
      const storedToken = await SecureStore.getItemAsync('stockwise_token');
      if (storedToken) {
        const decoded: DecodedToken = jwtDecode(storedToken);
        // Check if token has expired
        if (decoded.exp * 1000 < Date.now()) {
          await SecureStore.deleteItemAsync('stockwise_token');
        } else {
          setToken(storedToken);
          setUser({ id: decoded.id, role: decoded.role, name: '', email: '' });
        }
      }
    } catch {
      await SecureStore.deleteItemAsync('stockwise_token');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const res = await api.post('/api/auth/login', { email, password });
    const { token: receivedToken, user: userData } = res.data;
    
    await SecureStore.setItemAsync('stockwise_token', receivedToken);
    setToken(receivedToken);
    setUser(userData);
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('stockwise_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);