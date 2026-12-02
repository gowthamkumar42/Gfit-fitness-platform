'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import VideoCallManager from '@/components/VideoCallManager';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    } else if (!loading && user && user.role !== 'trainer' && !user.onboardingComplete) {
      router.push('/onboarding');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#fafafa] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-indigo-600 font-medium text-sm">Loading GFit...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#fafafa] text-slate-900">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen ml-0 lg:ml-60">
        <TopBar />
        <main className="flex-1 p-6 overflow-auto bg-[#fafafa]">
          {children}
        </main>
      </div>
      <VideoCallManager />
    </div>
  );
}
