'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  Dumbbell, LayoutDashboard, ListChecks,
  MessageCircle, User, LogOut, Star, Swords, Flame,
  Menu, X, TrendingUp, Apple, Camera, Sparkles, UserCheck
} from 'lucide-react';

const memberNavItems = [
  { href: '/dashboard/plan', label: 'Training', icon: Flame },
  { href: '/dashboard/workouts', label: 'Workouts', icon: Dumbbell },
  { href: '/dashboard/custom', label: 'Custom', icon: Swords },
  { href: '/dashboard/nutrition', label: 'Nutrition', icon: Apple },
  { href: '/dashboard/nutrition/scanner', label: 'Food Scanner', icon: Camera, badge: 'AI' },
  { href: '/dashboard/progress', label: 'Progress', icon: TrendingUp },
  { href: '/dashboard/ai-agent', label: 'AI Coach', icon: Sparkles, badge: 'AI' },
  { href: '/dashboard/chat', label: 'Trainer', icon: UserCheck },
  { href: '/dashboard/profile', label: 'Profile', icon: User },
];

const trainerNavItems = [
  { href: '/dashboard/trainer-portal', label: 'Client Hub', icon: UserCheck, badge: 'LIVE' },
  { href: '/dashboard/profile', label: 'Profile', icon: User },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navItems = user?.role === 'trainer' ? trainerNavItems : memberNavItems;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white">
      {/* Logo */}
      <div className="p-5 border-b border-zinc-200/80">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm bg-indigo-600">
            <Dumbbell className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-black tracking-tight text-slate-900">GFit</span>
        </Link>
      </div>

      {/* User info */}
      <div className="p-4 border-b border-zinc-200/80 bg-zinc-50/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm shadow-xs shrink-0 bg-indigo-600">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate text-slate-900">{user?.name}</p>
            <p className="text-xs text-indigo-600 font-semibold">
              {user?.role === 'trainer' ? 'Certified Trainer' : 'GFit Member'}
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-auto bg-white">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={active ? 'sidebar-item-active' : 'sidebar-item'}
            >
              <item.icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-zinc-400'}`} />
              <span className="flex-1">{item.label}</span>
              {'badge' in item && item.badge && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase ${
                  active ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'
                }`}>{item.badge}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-slate-100 bg-white">
        <button
          id="sidebar-logout"
          onClick={logout}
          className="sidebar-item w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700 border border-transparent hover:border-rose-200"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        id="sidebar-mobile-toggle"
        onClick={() => setOpen(!open)}
        className="lg:hidden fixed top-4 left-4 z-50 w-10 h-10 rounded-xl flex items-center justify-center shadow-sm bg-white border border-zinc-200 text-indigo-600"
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {open && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col z-30 bg-white border-r border-slate-200/80 shadow-sm">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <aside
        className={`lg:hidden fixed inset-y-0 left-0 w-72 flex flex-col z-50 transform transition-transform duration-300 bg-white border-r border-slate-200 shadow-xl ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
