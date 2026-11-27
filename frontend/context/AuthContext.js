import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../services/endpoints';
import { getToken, removeToken, saveToken, setUnauthorizedHandler } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const ONBOARDED_KEY = 'eventsphere_has_onboarded';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organizerProfile, setOrganizerProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  const handleLogout = useCallback(async () => {
    await removeToken();
    disconnectSocket();
    setUser(null);
    setOrganizerProfile(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      disconnectSocket();
      setUser(null);
      setOrganizerProfile(null);
    });
  }, []);

  const bootstrap = useCallback(async () => {
    try {
      const [onboardFlag, token] = await Promise.all([
        AsyncStorage.getItem(ONBOARDED_KEY),
        getToken(),
      ]);
      setHasOnboarded(onboardFlag === 'true');

      if (token) {
        const res = await authService.getMe();
        setUser(res.user);
        setOrganizerProfile(res.organizerProfile || null);
        connectSocket(res.user);
      }
    } catch (_) {
      await removeToken();
      setUser(null);
      setOrganizerProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const completeOnboarding = async () => {
    await AsyncStorage.setItem(ONBOARDED_KEY, 'true');
    setHasOnboarded(true);
  };

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    await saveToken(res.token);
    setUser(res.user);
    setOrganizerProfile(res.organizerProfile || null);
    connectSocket(res.user);
    return res;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    await saveToken(res.token);
    setUser(res.user);
    setOrganizerProfile(res.organizerProfile || null);
    connectSocket(res.user);
    return res;
  };

  const refreshProfile = async () => {
    const res = await authService.getMe();
    setUser(res.user);
    setOrganizerProfile(res.organizerProfile || null);
    return res;
  };

  const updateProfile = async (payload) => {
    const res = await authService.updateProfile(payload);
    setUser(res.user);
    return res;
  };

  const becomeOrganizer = async (payload) => {
    const res = await authService.becomeOrganizer(payload);
    setUser(res.user);
    setOrganizerProfile(res.organizerProfile);
    connectSocket(res.user);
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organizerProfile,
        isAuthenticated: Boolean(user),
        isOrganizer: user?.role === 'organizer' || user?.role === 'admin',
        isLoading,
        hasOnboarded,
        completeOnboarding,
        login,
        register,
        logout: handleLogout,
        refreshProfile,
        updateProfile,
        becomeOrganizer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
