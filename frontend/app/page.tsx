'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Dumbbell, Zap, BarChart3, Shield, ChevronRight,
  TrendingUp, Brain, UserCheck, Camera
} from 'lucide-react';

const features = [
  {
    icon: Dumbbell,
    title: 'Personalized Training Plans',
    description: 'Structured workout modules tailored to your goals, fitness level, and weekly schedule.',
  },
  {
    icon: BarChart3,
    title: 'Progress & Muscle Heatmap',
    description: 'Visualize your training consistency, body measurements, and muscle activation over time.',
  },
  {
    icon: Brain,
    title: 'AI Fitness Coach',
    description: 'Get instant, personalized answers for workouts, nutrition macros, and recovery.',
  },
  {
    icon: Camera,
    title: 'AI Food Scanner',
    description: 'Snap or upload a meal photo for instant calorie, protein, carb, and fat breakdown.',
  },
  {
    icon: UserCheck,
    title: '1-on-1 Personal Trainers',
    description: 'Connect with certified coaches for direct real-time chat and live HD video calls.',
  },
  {
    icon: Shield,
    title: 'Private & Secure',
    description: 'Your workouts, nutrition logs, and body metrics stay encrypted and private to your account.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 overflow-x-hidden">
      {/* Navbar */}
      <nav className="sticky top-0 w-full z-50 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black tracking-tight text-slate-900">GFit</span>
          </Link>

          <div className="hidden md:flex items-center gap-8 font-semibold">
            <a href="#features" className="text-slate-600 hover:text-indigo-600 transition-colors text-sm">Features</a>
            <a href="#how-it-works" className="text-slate-600 hover:text-indigo-600 transition-colors text-sm">How It Works</a>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link href={user.role === 'trainer' ? '/dashboard/trainer-portal' : '/dashboard'} className="btn-primary text-sm py-2 px-5">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/auth/login" className="btn-secondary text-sm py-2 px-5">
                  Sign In
                </Link>
                <Link href="/auth/signup" className="btn-primary text-sm py-2 px-5">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative py-20 sm:py-28 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-6 uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5" />
            Smart Fitness &amp; Coaching Platform
          </div>

          <h1 className="text-4xl sm:text-6xl font-black mb-6 leading-tight tracking-tight text-slate-900">
            Train Smarter.{' '}
            <span className="text-indigo-600">Track Everything.</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
            GFit brings together structured workouts, nutrition &amp; photo macro scanning, an AI fitness coach,
            and live 1-on-1 personal training in one clean workspace.
          </p>

          <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
            <Link href="/auth/signup" className="btn-primary text-sm sm:text-base py-3.5 px-7 inline-flex items-center justify-center gap-2 rounded-xl">
              Start Free Today
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link href="/auth/login" className="btn-secondary text-sm sm:text-base py-3.5 px-7 rounded-xl">
              Sign In (Member / Trainer)
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-20 px-6 border-t border-zinc-200/80 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-3">
              Everything You Need in One Place
            </h2>
            <p className="text-slate-500 text-sm sm:text-base max-w-xl mx-auto">
              Designed for clarity — zero clutter, just the tools that help you stay consistent.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="p-6 rounded-2xl bg-[#fafafa] border border-zinc-200 hover:border-indigo-300 transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mb-4">
                  <feature.icon className="w-5 h-5 text-indigo-600" />
                </div>
                <h3 className="text-base font-bold mb-1.5 text-slate-900">{feature.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-16 sm:py-20 px-6 border-t border-zinc-200/80 bg-[#fafafa]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Get Started in 3 Simple Steps</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: '01', title: 'Set Your Goals', desc: 'Complete a quick profile setup with your metrics and training focus.' },
              { step: '02', title: 'Train & Log Meals', desc: 'Follow workout modules, build custom routines, and scan meals effortlessly.' },
              { step: '03', title: 'Coach & Progress', desc: 'Track your muscle heatmap and connect with AI or a personal trainer.' },
            ].map((item) => (
              <div key={item.step} className="bg-white border border-zinc-200 rounded-2xl p-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto mb-4">
                  <span className="text-base font-black text-indigo-600">{item.step}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1.5">{item.title}</h3>
                <p className="text-slate-600 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 py-8 px-6 bg-white">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900 text-sm">GFit</span>
          </div>
          <p className="text-slate-500 text-xs">© 2026 GFit. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
