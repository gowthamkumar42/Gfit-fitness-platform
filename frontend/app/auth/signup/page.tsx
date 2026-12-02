'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Dumbbell, Eye, EyeOff, ArrowRight, Check } from 'lucide-react';

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type SignupForm = z.infer<typeof signupSchema>;

const passwordRules = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'Contains a letter', test: (p: string) => /[a-zA-Z]/.test(p) },
  { label: 'Contains a number', test: (p: string) => /\d/.test(p) },
];

export default function SignupPage() {
  const { register: authRegister } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupForm) => {
    setLoading(true);
    try {
      await authRegister(data.name, data.email, data.password);
      toast.success("Account created! Let's set up your profile 🏋️");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Dumbbell className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-black bg-gradient-to-r from-indigo-600 via-indigo-600 to-indigo-500 bg-clip-text text-transparent">GFit</span>
        </div>

        <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Create your account</h2>
        <p className="text-slate-500 text-sm mb-8">Start your fitness transformation today — it&apos;s free.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" suppressHydrationWarning>
          <div>
            <label className="label">Full Name</label>
            <input
              id="signup-name"
              type="text"
              className="input bg-[#fafafa] border-zinc-200 text-slate-900 py-3 rounded-2xl"
              placeholder="Alex Johnson"
              suppressHydrationWarning
              {...register('name')}
            />
            {errors.name && <p className="text-rose-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="label">Email</label>
            <input
              id="signup-email"
              type="email"
              className="input bg-[#fafafa] border-zinc-200 text-slate-900 py-3 rounded-2xl"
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
                id="signup-password"
                type={showPass ? 'text' : 'password'}
                className="input bg-[#fafafa] border-zinc-200 text-slate-900 py-3 rounded-2xl pr-12"
                placeholder="••••••••"
                suppressHydrationWarning
                {...register('password', {
                  onChange: (e) => setPassword(e.target.value),
                })}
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

            {/* Password strength */}
            {password && (
              <div className="mt-2 space-y-1">
                {passwordRules.map((rule) => (
                  <div key={rule.label} className={`flex items-center gap-2 text-xs ${rule.test(password) ? 'text-indigo-600 font-semibold' : 'text-slate-400'}`}>
                    <Check className="w-3 h-3" />
                    {rule.label}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="label">Confirm Password</label>
            <input
              id="signup-confirm-password"
              type="password"
              className="input bg-[#fafafa] border-zinc-200 text-slate-900 py-3 rounded-2xl"
              placeholder="••••••••"
              suppressHydrationWarning
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && <p className="text-rose-500 text-xs mt-1">{errors.confirmPassword.message}</p>}
          </div>

          <button
            id="signup-submit"
            type="submit"
            disabled={loading}
            suppressHydrationWarning
            className="btn-primary w-full py-3.5 rounded-2xl text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 mt-6 shadow-md shadow-indigo-500/20"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>Create Account <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </form>

        <p className="text-slate-400 text-xs text-center mt-4">
          By creating an account, you agree to our Terms of Service and Privacy Policy.
        </p>

        <div className="mt-6 text-center">
          <p className="text-slate-500 text-sm">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-indigo-600 hover:text-indigo-700 font-semibold">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
