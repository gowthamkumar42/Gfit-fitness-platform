'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Dumbbell, ChevronRight, ChevronLeft, Check } from 'lucide-react';

const steps = ['Personal Info', 'Body Metrics', 'Fitness Goals', 'Experience'];

const goals = [
  { value: 'weight_loss', label: 'Lose Weight', emoji: '🔥', desc: 'Burn fat and slim down' },
  { value: 'weight_gain', label: 'Gain Weight', emoji: '📈', desc: 'Healthy mass & calories' },
  { value: 'muscle_building', label: 'Build Muscle', emoji: '💪', desc: 'Strength & hypertrophy' },
  { value: 'maintenance', label: 'Maintain', emoji: '⚖️', desc: 'Stay fit and healthy' },
  { value: 'endurance', label: 'Endurance', emoji: '🏃', desc: 'Cardio & stamina' },
];

const activityLevels = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Little to no exercise' },
  { value: 'lightly_active', label: 'Lightly Active', desc: '1-3 days/week' },
  { value: 'moderately_active', label: 'Moderately Active', desc: '3-5 days/week' },
  { value: 'very_active', label: 'Very Active', desc: '6-7 days/week' },
  { value: 'super_active', label: 'Super Active', desc: 'Athletic/physical job' },
];

const fitnessLevels = [
  { value: 'beginner', label: 'Beginner', desc: 'New to working out (<1 year)' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Some experience (1-3 years)' },
  { value: 'advanced', label: 'Advanced', desc: 'Experienced (3+ years)' },
];

export default function OnboardingPage() {
  const { updateUser } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    age: '',
    gender: '',
    height: '',
    weight: '',
    targetWeight: '',
    goal: '',
    activityLevel: 'moderately_active',
    fitnessLevel: 'beginner',
    workoutsPerWeek: '3',
  });

  const update = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const canProceed = () => {
    if (step === 0) return form.age && form.gender;
    if (step === 1) return form.height && form.weight;
    if (step === 2) return form.goal;
    if (step === 3) return form.activityLevel && form.fitnessLevel;
    return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { data } = await api.put('/api/users/fitness-profile', {
        age: Number(form.age),
        gender: form.gender,
        height: Number(form.height),
        weight: Number(form.weight),
        targetWeight: form.targetWeight ? Number(form.targetWeight) : undefined,
        goal: form.goal,
        activityLevel: form.activityLevel,
        fitnessLevel: form.fitnessLevel,
        workoutsPerWeek: Number(form.workoutsPerWeek),
      });
      updateUser(data.user);
      toast.success('Profile set up! Generating your plan... 🎯');
      router.push('/dashboard');
    } catch {
      toast.error('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Dumbbell className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-indigo-500 bg-clip-text text-transparent">
            GFit Setup
          </span>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            {steps.map((s, i) => (
              <div key={s} className={`text-xs font-bold ${i <= step ? 'text-indigo-600' : 'text-slate-400'}`}>
                {s}
              </div>
            ))}
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${((step + 1) / steps.length) * 100}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-1.5 font-semibold">Step {step + 1} of {steps.length}</p>
        </div>

        {/* Step content */}
        <div className="card bg-white border-zinc-200 shadow-sm min-h-[320px]">
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="text-2xl font-bold text-slate-900">Tell us about yourself</h2>
              <p className="text-slate-500 text-sm">This helps us personalize your workout experience</p>
              <div>
                <label className="label">Age</label>
                <input
                  id="onboarding-age"
                  type="number"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  placeholder="25"
                  value={form.age}
                  onChange={(e) => update('age', e.target.value)}
                  min={13}
                  max={100}
                />
              </div>
              <div>
                <label className="label">Gender</label>
                <div className="grid grid-cols-3 gap-3">
                  {['male', 'female', 'other'].map((g) => (
                    <button
                      key={g}
                      id={`gender-${g}`}
                      type="button"
                      onClick={() => update('gender', g)}
                      className={`py-3 rounded-xl border text-sm font-bold capitalize transition-all ${
                        form.gender === g
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-zinc-200 bg-[#fafafa] text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-2xl font-bold text-slate-900">Your body metrics</h2>
              <p className="text-slate-500 text-sm">Used to calculate BMI and personalize intensity</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Height (cm)</label>
                  <input
                    id="onboarding-height"
                    type="number"
                    className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                    placeholder="175"
                    value={form.height}
                    onChange={(e) => update('height', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Weight (kg)</label>
                  <input
                    id="onboarding-weight"
                    type="number"
                    className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                    placeholder="70"
                    value={form.weight}
                    onChange={(e) => update('weight', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label">Target Weight (kg) — optional</label>
                <input
                  id="onboarding-target-weight"
                  type="number"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  placeholder="65"
                  value={form.targetWeight}
                  onChange={(e) => update('targetWeight', e.target.value)}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-2xl font-bold text-slate-900">What&apos;s your goal?</h2>
              <p className="text-slate-500 text-sm">Choose your primary fitness objective</p>
              <div className="grid grid-cols-1 gap-3">
                {goals.map((g) => (
                  <button
                    key={g.value}
                    id={`goal-${g.value}`}
                    type="button"
                    onClick={() => update('goal', g.value)}
                    className={`flex items-center gap-4 p-4 rounded-2xl border text-left transition-all ${
                      form.goal === g.value
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-zinc-200 bg-[#fafafa] hover:border-slate-300'
                    }`}
                  >
                    <span className="text-2xl">{g.emoji}</span>
                    <div>
                      <p className={`font-bold ${form.goal === g.value ? 'text-indigo-700' : 'text-slate-900'}`}>{g.label}</p>
                      <p className="text-xs text-slate-500">{g.desc}</p>
                    </div>
                    {form.goal === g.value && <Check className="w-5 h-5 text-indigo-600 ml-auto" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900">Your experience level</h2>
              <div>
                <label className="label mb-3 block">Activity Level</label>
                <div className="space-y-2">
                  {activityLevels.map((l) => (
                    <button
                      key={l.value}
                      type="button"
                      onClick={() => update('activityLevel', l.value)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                        form.activityLevel === l.value
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-zinc-200 bg-[#fafafa] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex-1">
                        <p className={`text-sm font-bold ${form.activityLevel === l.value ? 'text-indigo-700' : 'text-slate-900'}`}>{l.label}</p>
                        <p className="text-xs text-slate-500">{l.desc}</p>
                      </div>
                      {form.activityLevel === l.value && <Check className="w-4 h-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label mb-3 block">Fitness Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {fitnessLevels.map((l) => (
                    <button
                      key={l.value}
                      type="button"
                      onClick={() => update('fitnessLevel', l.value)}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        form.fitnessLevel === l.value
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-zinc-200 bg-[#fafafa] hover:border-slate-300'
                      }`}
                    >
                      <p className={`text-sm font-bold ${form.fitnessLevel === l.value ? 'text-indigo-700' : 'text-slate-900'}`}>{l.label}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{l.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Workouts Per Week</label>
                <input
                  id="onboarding-workouts-per-week"
                  type="range"
                  min={1}
                  max={7}
                  value={form.workoutsPerWeek}
                  onChange={(e) => update('workoutsPerWeek', e.target.value)}
                  className="w-full accent-indigo-600"
                />
                <p className="text-center text-indigo-700 font-bold mt-1 text-sm">{form.workoutsPerWeek} days/week</p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex gap-4 mt-6">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="btn-secondary flex items-center gap-2 py-3 px-5"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          )}
          {step < steps.length - 1 ? (
            <button
              id="onboarding-next"
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={!canProceed()}
              className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-wider shadow-md shadow-indigo-500/20"
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              id="onboarding-finish"
              type="button"
              onClick={handleSubmit}
              disabled={loading || !canProceed()}
              className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-wider shadow-md shadow-indigo-500/20"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <><Check className="w-4 h-4" /> Complete Setup</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
