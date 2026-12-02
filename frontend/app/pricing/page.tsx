'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Check, Crown, Zap } from 'lucide-react';
import Link from 'next/link';

const features = {
  free: [
    '200+ predefined workouts',
    'Personalized workout plan',
    'Workout & weight logging',
    'Progress charts & muscle heatmap',
    'AI Coach & Food Scanner',
    'Custom workout builder',
  ],
  premium: [
    'Everything in Free',
    'Unlimited AI Coach conversations',
    '1-on-1 Personal Trainer access',
    'Enhanced adaptive workout plans',
    'Priority AI support',
    'Advanced analytics & CSV export',
    'Full nutrition & macro tracking',
  ],
};

export default function PricingPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    if (!user) { window.location.href = '/auth/signup?plan=premium'; return; }
    setLoading(true);
    try {
      const { data } = await api.post('/api/stripe/checkout');
      if (data.isPlaceholder) {
        toast.error('Stripe is not configured yet. Add your Stripe keys to enable payments.');
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      toast.error('Failed to create checkout session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 py-16 px-6">
      <div className="max-w-5xl mx-auto">
        {/* Nav */}
        <div className="flex items-center justify-between mb-12">
          <Link href="/" className="text-slate-500 hover:text-slate-900 transition-colors text-sm font-semibold flex items-center gap-1">
            ← Back to home
          </Link>
          {user && <Link href="/dashboard" className="btn-secondary text-sm py-2">Dashboard</Link>}
        </div>

        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-4 uppercase tracking-wider">
            <Crown className="w-4 h-4" /> Simple Pricing
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 text-slate-900">
            Choose Your <span className="bg-gradient-to-r from-indigo-600 to-indigo-600 bg-clip-text text-transparent">Fitness Journey</span>
          </h1>
          <p className="text-slate-500 text-base">Start free, upgrade when you&apos;re ready for more power.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {/* Free */}
          <div className="card bg-white border-zinc-200 shadow-xs flex flex-col">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-1">Free</h2>
              <p className="text-slate-500 text-sm">Perfect for getting started</p>
              <div className="flex items-end gap-1 mt-4">
                <span className="text-5xl font-black text-indigo-600">₹0</span>
                <span className="text-slate-500 mb-1">/forever</span>
              </div>
            </div>
            <ul className="space-y-3 flex-1 mb-8">
              {features.free.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700">{f}</span>
                </li>
              ))}
            </ul>
            {user ? (
              <Link href="/dashboard" className="btn-secondary text-center block py-3">Go to Dashboard</Link>
            ) : (
              <Link href="/auth/signup" className="btn-secondary text-center block py-3">Get Started Free</Link>
            )}
          </div>

          {/* Premium */}
          <div className="card bg-white border-indigo-500/60 bg-gradient-to-b from-indigo-50/60 to-white flex flex-col relative shadow-xl shadow-indigo-500/10">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2">
              <span className="px-5 py-1.5 rounded-full bg-indigo-600 text-white font-bold text-xs shadow-md uppercase tracking-wider">
                ⭐ Most Popular
              </span>
            </div>
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold text-slate-900">Premium</h2>
                <Crown className="w-5 h-5 text-indigo-600" />
              </div>
              <p className="text-slate-500 text-sm">For serious fitness enthusiasts</p>
              <div className="flex items-end gap-1 mt-4">
                <span className="text-5xl font-black text-indigo-700">₹799</span>
                <span className="text-slate-500 mb-1">/month</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Cancel anytime</p>
            </div>
            <ul className="space-y-3 flex-1 mb-8">
              {features.premium.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm">
                  <Zap className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700">{f}</span>
                </li>
              ))}
            </ul>
            {user?.role === 'premium' || user?.role === 'admin' ? (
              <div className="badge-emerald text-center py-3 rounded-xl font-bold text-sm justify-center">
                ✓ You&apos;re on Premium!
              </div>
            ) : (
              <button
                id="upgrade-btn"
                onClick={handleUpgrade}
                disabled={loading}
                className="btn-primary flex items-center justify-center gap-2 py-3.5 text-sm font-bold uppercase tracking-wider shadow-md shadow-indigo-500/20"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <><Crown className="w-4 h-4" /> Upgrade to Premium</>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="text-center mt-12 text-xs text-slate-400">
          <p>🔒 Secure payment powered by Stripe · Cancel anytime</p>
        </div>
      </div>
    </div>
  );
}
