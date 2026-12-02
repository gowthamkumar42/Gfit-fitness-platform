'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Dumbbell, Eye, EyeOff, ArrowRight, UserCheck, User } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const [loginMode, setLoginMode] = useState<'user' | 'trainer'>('user');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      await login(data.email, data.password, loginMode);
      toast.success(loginMode === 'trainer' ? 'Welcome back, Coach! 🏋️' : 'Welcome back! 💪');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoTrainer = () => {
    setValue('email', 'karthik.trainer@gfit.com');
    setValue('password', 'Trainer@123');
  };

  return (
    <div className="min-h-screen bg-[#fafafa] flex text-slate-900">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-50 via-[#fafafa] to-slate-100 items-center justify-center p-12 relative overflow-hidden border-r border-zinc-200">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/3 right-1/4 w-64 h-64 bg-indigo-400/10 rounded-full blur-3xl" />
        </div>
        <div className="relative text-center">
          <div className="w-20 h-20 rounded-2xl bg-indigo-600 flex items-center justify-center mx-auto mb-8 animate-pulse-glow shadow-lg shadow-indigo-600/20">
            <Dumbbell className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black mb-4 text-slate-900 tracking-tight">GFit</h1>
          <p className="text-slate-600 text-base max-w-sm">
            Your AI-powered fitness companion. Train smarter, recover better, progress faster.
          </p>
          <div className="mt-12 grid grid-cols-2 gap-4">
            {[
              { value: '50K+', label: 'Active Users' },
              { value: '4.9★', label: 'Rating' },
              { value: '200+', label: 'Workouts' },
              { value: '2M+', label: 'Sessions' },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-zinc-200 rounded-2xl p-4 text-center shadow-xs">
                <div className="font-bold text-indigo-600 text-lg">{s.value}</div>
                <div className="text-xs text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-[#fafafa]">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black text-slate-900">GFit</span>
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Welcome back</h2>
          <p className="text-slate-500 text-sm mb-5">Sign in as a Member or Certified Trainer</p>

          {/* User / Trainer Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-zinc-200/70 rounded-2xl border border-zinc-200 mb-6">
            <button
              type="button"
              onClick={() => setLoginMode('user')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                loginMode === 'user'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4" /> Member Login
            </button>
            <button
              type="button"
              onClick={() => setLoginMode('trainer')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                loginMode === 'trainer'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4" /> Trainer Login
            </button>
          </div>

          {loginMode === 'trainer' && (
            <div className="mb-5 p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-3">
              <div className="text-xs text-indigo-900">
                <p className="font-bold">Demo Trainer Account</p>
                <p className="text-[11px] text-indigo-700">karthik.trainer@gfit.com · Trainer@123</p>
              </div>
              <button
                type="button"
                onClick={fillDemoTrainer}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 shrink-0"
              >
                Auto Fill
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" suppressHydrationWarning>
            <div>
              <label className="label">Email</label>
              <input
                id="login-email"
                type="email"
                className="input bg-white border-slate-200 text-slate-900 py-3 rounded-2xl shadow-xs"
                placeholder="you@example.com"
                suppressHydrationWarning
                {...register('email')}
              />
              {errors.email && <p className="text-rose-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  className="input bg-white border-slate-200 text-slate-900 py-3 rounded-2xl pr-12 shadow-xs"
                  placeholder="••••••••"
                  suppressHydrationWarning
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  suppressHydrationWarning
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-rose-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              suppressHydrationWarning
              className="btn-primary w-full py-3.5 rounded-2xl text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 mt-6 shadow-md shadow-emerald-500/20"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Sign In <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-slate-500 text-sm">
              Don't have an account?{' '}
              <Link href="/auth/signup" className="text-indigo-600 hover:text-indigo-700 font-semibold">
                Sign up free
              </Link>
            </p>
          </div>

          {/* Demo credentials hint */}
          <div className="mt-6 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <p className="text-emerald-700 text-xs font-bold mb-1">🔑 Demo Credentials</p>
            <p className="text-slate-600 text-xs">Email: demo@gfit.com | Password: demo1234</p>
          </div>
        </div>
      </div>
    </div>
  );
}
