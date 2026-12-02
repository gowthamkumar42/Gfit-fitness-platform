'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

interface FitnessProfile {
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  goal?: string;
  activityLevel?: string;
  fitnessLevel?: string;
  targetWeight?: number;
  workoutsPerWeek?: number;
}

interface User {
  id: string;
  name: string;
  email: string;
  role: 'free' | 'premium' | 'admin' | 'trainer' | 'user';
  onboardingComplete: boolean;
  fitnessProfile?: FitnessProfile;
  trainerProfile?: {
    id: string;
    title: string;
    specialty: string;
    experience: string;
    bio: string;
    skills: string[];
    feeMonthlyINR: number;
    feeQuarterlyINR: number;
    rating: number;
    reviewsCount: number;
    welcomeMessage: string;
  };
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, expectedRole?: 'user' | 'trainer') => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = async () => {
    try {
      const { data } = await api.get('/api/users/profile');
      setUser(data.user);
    } catch {
      setUser(null);
      localStorage.removeItem('accessToken');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      refreshUser().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string, expectedRole?: 'user' | 'trainer') => {
    const { data } = await api.post('/api/auth/login', { email, password });
    const actualRole = (data.user?.role || '').toLowerCase();

    if (expectedRole === 'trainer' && actualRole !== 'trainer') {
      await api.post('/api/auth/logout').catch(() => {});
      localStorage.removeItem('accessToken');
      throw new Error('This account is not a Trainer account. Switch to Member Login.');
    }
    if (expectedRole === 'user' && actualRole === 'trainer') {
      await api.post('/api/auth/logout').catch(() => {});
      localStorage.removeItem('accessToken');
      throw new Error('This is a Trainer account. Please switch to Trainer Login.');
    }

    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
    if (actualRole === 'trainer') {
      router.push('/dashboard/trainer-portal');
    } else if (!data.user.onboardingComplete) {
      router.push('/onboarding');
    } else {
      router.push('/dashboard');
    }
  };

  const register = async (name: string, email: string, password: string) => {
    const { data } = await api.post('/api/auth/register', { name, email, password });
    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
    router.push('/onboarding');
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } finally {
      localStorage.removeItem('accessToken');
      setUser(null);
      router.push('/');
    }
  };

  const updateUser = (updates: Partial<User>) => {
    setUser((prev) => prev ? { ...prev, ...updates } : null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
