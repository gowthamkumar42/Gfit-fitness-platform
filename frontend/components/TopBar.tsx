'use client';

import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Bell, CheckCircle2, Sparkles, Flame } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

const breadcrumbs: Record<string, string> = {
  '/dashboard': 'Training',
  '/dashboard/plan': 'Training Modules & Schedule',
  '/dashboard/workouts': 'Workout Library',
  '/dashboard/custom': 'Custom Workout Builder',
  '/dashboard/nutrition': 'Nutrition Tracker',
  '/dashboard/nutrition/scanner': 'AI Food Scanner',
  '/dashboard/progress': 'Progress & Analytics',
  '/dashboard/ai-agent': 'AI Coach',
  '/dashboard/chat': 'Personal Trainer',
  '/dashboard/trainer-portal': 'Trainer Client Hub',
  '/dashboard/profile': 'My Profile',
};

export default function TopBar() {
  const { user } = useAuth();
  const pathname = usePathname();
  const title = breadcrumbs[pathname] || 'Dashboard';
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-16 flex items-center justify-between pl-16 pr-6 lg:px-6 sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-zinc-200/80">
      <div className="min-w-0">
        <h1 className="text-base font-bold text-slate-900 truncate">{title}</h1>
        <p className="text-xs text-indigo-600 font-semibold truncate">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="relative" ref={notifRef}>
          <button
            id="topbar-notifications"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="w-9 h-9 rounded-xl flex items-center justify-center relative transition-all bg-zinc-100/80 border border-zinc-200 text-zinc-600 hover:text-slate-900 hover:border-indigo-500/50"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-indigo-600" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-zinc-200 rounded-2xl shadow-xl p-3 space-y-2 z-50">
              <p className="text-xs font-extrabold text-slate-900 px-2 pt-1">Activity &amp; Reminders</p>
              <Link
                href="/dashboard/plan"
                onClick={() => setNotifOpen(false)}
                className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-zinc-50 transition-colors"
              >
                <Flame className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">Today&apos;s Training Ready</p>
                  <p className="text-[11px] text-slate-500">Pick a workout module to keep your streak alive.</p>
                </div>
              </Link>
              <Link
                href="/dashboard/ai-agent"
                onClick={() => setNotifOpen(false)}
                className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-zinc-50 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">AI Coach Available</p>
                  <p className="text-[11px] text-slate-500">Ask for meal macros or a custom daily split.</p>
                </div>
              </Link>
              <div className="flex items-center gap-2 px-2 pt-1 border-t border-zinc-100 text-[11px] text-indigo-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> All systems synced
              </div>
            </div>
          )}
        </div>

        <Link
          href="/dashboard/profile"
          className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-white text-sm shadow-xs bg-indigo-600 hover:bg-indigo-700 transition-colors"
          title="Profile"
        >
          {user?.name?.charAt(0).toUpperCase()}
        </Link>
      </div>
    </header>
  );
}
