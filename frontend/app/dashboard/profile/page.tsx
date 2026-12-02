'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Crown, Pencil, Check, X, CreditCard, ShieldCheck, IndianRupee, Star } from 'lucide-react';

const goals = ['weight_loss', 'weight_gain', 'muscle_building', 'maintenance', 'endurance'];
const genders = ['male', 'female', 'other'];
const fitnessLevels = ['beginner', 'intermediate', 'advanced'];
const activityLevels = ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'super_active'];

const dbGoalToForm: Record<string, string> = {
  LOSE_WEIGHT: 'weight_loss',
  BUILD_MUSCLE: 'muscle_building',
  MAINTAIN_FITNESS: 'maintenance',
  INCREASE_STAMINA: 'endurance',
};

const dbActivityToForm: Record<string, string> = {
  SEDENTARY: 'sedentary',
  LIGHTLY_ACTIVE: 'lightly_active',
  MODERATELY_ACTIVE: 'moderately_active',
  VERY_ACTIVE: 'very_active',
  EXTRA_ACTIVE: 'super_active',
};

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const isTrainer = user?.role === 'trainer';

  const [editing, setEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingFitness, setSavingFitness] = useState(false);
  const [savingTrainer, setSavingTrainer] = useState(false);
  const [subscription, setSubscription] = useState<any>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  const [profile, setProfile] = useState({ name: user?.name || '', avatar: '' });
  const [fitness, setFitness] = useState({
    age: user?.fitnessProfile?.age || '',
    gender: user?.fitnessProfile?.gender ? user.fitnessProfile.gender.toLowerCase() : '',
    height: user?.fitnessProfile?.height || '',
    weight: user?.fitnessProfile?.weight || '',
    targetWeight: user?.fitnessProfile?.targetWeight || '',
    goal: user?.fitnessProfile?.goal ? (dbGoalToForm[user.fitnessProfile.goal] || user.fitnessProfile.goal.toLowerCase()) : '',
    activityLevel: user?.fitnessProfile?.activityLevel ? (dbActivityToForm[user.fitnessProfile.activityLevel] || user.fitnessProfile.activityLevel.toLowerCase()) : 'moderately_active',
    fitnessLevel: user?.fitnessProfile?.fitnessLevel || 'beginner',
    workoutsPerWeek: user?.fitnessProfile?.workoutsPerWeek || 3,
  });

  const [trainerForm, setTrainerForm] = useState({
    title: '',
    specialty: '',
    experience: '',
    feeMonthlyINR: 2499,
    feeQuarterlyINR: 6499,
    skills: '',
    bio: '',
    welcomeMessage: '',
  });

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name || '', avatar: '' });
      if (user.fitnessProfile) {
        const fp = user.fitnessProfile;
        setFitness({
          age: fp.age || '',
          gender: fp.gender ? fp.gender.toLowerCase() : '',
          height: fp.height || '',
          weight: fp.weight || '',
          targetWeight: fp.targetWeight || '',
          goal: fp.goal ? (dbGoalToForm[fp.goal] || fp.goal.toLowerCase()) : '',
          activityLevel: fp.activityLevel ? (dbActivityToForm[fp.activityLevel] || fp.activityLevel.toLowerCase()) : 'moderately_active',
          fitnessLevel: fp.fitnessLevel || 'beginner',
          workoutsPerWeek: fp.workoutsPerWeek || 3,
        });
      }
      if (user.trainerProfile) {
        const tp = user.trainerProfile;
        setTrainerForm({
          title: tp.title || '',
          specialty: tp.specialty || '',
          experience: tp.experience || '',
          feeMonthlyINR: tp.feeMonthlyINR ?? 2499,
          feeQuarterlyINR: tp.feeQuarterlyINR ?? 6499,
          skills: Array.isArray(tp.skills) ? tp.skills.join(', ') : '',
          bio: tp.bio || '',
          welcomeMessage: tp.welcomeMessage || '',
        });
      }
    }
  }, [user]);

  useEffect(() => {
    if (!isTrainer) {
      api.get('/api/stripe/status').then(({ data }) => setSubscription(data.subscription)).catch(() => {});
    }
  }, [isTrainer]);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      await api.put('/api/users/profile', profile);
      await refreshUser();
      setEditing(false);
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const saveFitness = async () => {
    setSavingFitness(true);
    try {
      await api.put('/api/users/fitness-profile', {
        age: Number(fitness.age),
        gender: fitness.gender,
        height: Number(fitness.height),
        weight: Number(fitness.weight),
        targetWeight: fitness.targetWeight ? Number(fitness.targetWeight) : undefined,
        goal: fitness.goal,
        activityLevel: fitness.activityLevel,
        fitnessLevel: fitness.fitnessLevel,
        workoutsPerWeek: Number(fitness.workoutsPerWeek),
      });
      await refreshUser();
      toast.success('Fitness profile updated!');
    } catch {
      toast.error('Failed to update fitness profile.');
    } finally {
      setSavingFitness(false);
    }
  };

  const saveTrainerProfile = async () => {
    setSavingTrainer(true);
    try {
      await api.put('/api/trainers/profile', {
        ...trainerForm,
        feeMonthlyINR: Number(trainerForm.feeMonthlyINR),
        feeQuarterlyINR: Number(trainerForm.feeQuarterlyINR),
      });
      await refreshUser();
      toast.success('Trainer profile updated!');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to update trainer profile.');
    } finally {
      setSavingTrainer(false);
    }
  };

  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const { data } = await api.post('/api/stripe/portal');
      if (data.url) window.location.href = data.url;
    } catch {
      toast.error('Failed to open billing portal.');
    } finally {
      setPortalLoading(false);
    }
  };

  const bmi = user?.fitnessProfile?.height && user?.fitnessProfile?.weight
    ? (user.fitnessProfile.weight / Math.pow(user.fitnessProfile.height / 100, 2)).toFixed(1)
    : null;

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Account Info */}
      <div className="card bg-white border-zinc-200/90 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-900">Account Info</h2>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="btn-secondary text-sm py-2 flex items-center gap-2">
              <Pencil className="w-4 h-4" /> Edit Profile
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setEditing(false)} className="btn-danger text-sm py-2 flex items-center gap-2">
                <X className="w-4 h-4" />
              </button>
              <button onClick={saveProfile} disabled={savingProfile} className="btn-primary text-sm py-2 flex items-center gap-2">
                <Check className="w-4 h-4" /> {savingProfile ? 'Saving...' : 'Save'}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 border border-indigo-400/30 flex items-center justify-center font-black text-2xl text-white shadow-md shadow-indigo-500/20">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            {editing ? (
              <input
                id="profile-name"
                type="text"
                className="input py-2 bg-[#fafafa] border-zinc-200 text-slate-900 font-bold text-lg"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            ) : (
              <p className="text-xl font-bold text-slate-900">{user?.name}</p>
            )}
            <p className="text-slate-500 text-sm">{user?.email}</p>
          </div>
        </div>

        <div className="flex gap-3 flex-wrap">
          {isTrainer ? (
            <>
              <span className="badge badge-emerald flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Certified Trainer
              </span>
              {user?.trainerProfile?.specialty && (
                <span className="badge badge-cyan">{user.trainerProfile.specialty}</span>
              )}
              {user?.trainerProfile?.rating && (
                <span className="badge bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" /> {user.trainerProfile.rating} ({user.trainerProfile.reviewsCount} reviews)
                </span>
              )}
            </>
          ) : (
            <>
              <span className={`badge ${subscription?.isPremium || user?.role === 'admin' || user?.role === 'premium' ? 'badge-emerald' : 'badge-cyan'} flex items-center gap-1`}>
                {(subscription?.isPremium || user?.role === 'admin' || user?.role === 'premium') && <Crown className="w-3 h-3 text-indigo-600" />}
                {subscription?.isPremium || user?.role === 'admin' || user?.role === 'premium' ? 'Premium Member' : 'Free Plan'}
              </span>
              {bmi && (
                <span className="badge badge-emerald">BMI: {bmi}</span>
              )}
            </>
          )}
        </div>
      </div>

      {isTrainer ? (
        /* ── TRAINER PROFESSIONAL PROFILE & INR RATES ── */
        <>
          <div className="card bg-white border-zinc-200/90 shadow-xs">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-indigo-600" /> Coaching Plans &amp; Fees (INR)
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200">
                <p className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Monthly Plan</p>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  ₹{Number(trainerForm.feeMonthlyINR || 0).toLocaleString('en-IN')}
                  <span className="text-xs font-medium text-slate-500"> /month</span>
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#fafafa] border border-zinc-200">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Quarterly Plan (3 Months)</p>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  ₹{Number(trainerForm.feeQuarterlyINR || 0).toLocaleString('en-IN')}
                  <span className="text-xs font-medium text-slate-500"> /quarter</span>
                </p>
              </div>
            </div>
          </div>

          <div className="card bg-white border-zinc-200/90 shadow-xs">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Trainer Professional Details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Coach Title</label>
                <input
                  type="text"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  value={trainerForm.title}
                  onChange={(e) => setTrainerForm({ ...trainerForm, title: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Specialization</label>
                <input
                  type="text"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  value={trainerForm.specialty}
                  onChange={(e) => setTrainerForm({ ...trainerForm, specialty: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Experience</label>
                <input
                  type="text"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  value={trainerForm.experience}
                  onChange={(e) => setTrainerForm({ ...trainerForm, experience: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Monthly Fee (₹ INR)</label>
                <input
                  type="number"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  value={trainerForm.feeMonthlyINR}
                  onChange={(e) => setTrainerForm({ ...trainerForm, feeMonthlyINR: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Quarterly Fee (₹ INR)</label>
                <input
                  type="number"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  value={trainerForm.feeQuarterlyINR}
                  onChange={(e) => setTrainerForm({ ...trainerForm, feeQuarterlyINR: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Skills (comma separated)</label>
                <input
                  type="text"
                  className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                  value={trainerForm.skills}
                  onChange={(e) => setTrainerForm({ ...trainerForm, skills: e.target.value })}
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="label">Bio</label>
              <textarea
                rows={3}
                className="input bg-[#fafafa] border-zinc-200 text-slate-900 resize-none"
                value={trainerForm.bio}
                onChange={(e) => setTrainerForm({ ...trainerForm, bio: e.target.value })}
              />
            </div>

            <div className="mt-4">
              <label className="label">Client Welcome Message</label>
              <input
                type="text"
                className="input bg-[#fafafa] border-zinc-200 text-slate-900"
                value={trainerForm.welcomeMessage}
                onChange={(e) => setTrainerForm({ ...trainerForm, welcomeMessage: e.target.value })}
              />
            </div>

            <button
              onClick={saveTrainerProfile}
              disabled={savingTrainer}
              className="btn-primary mt-6 flex items-center gap-2 shadow-md shadow-indigo-500/20"
            >
              {savingTrainer ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
              {savingTrainer ? 'Saving...' : 'Save Trainer Profile'}
            </button>
          </div>
        </>
      ) : (
        /* ── MEMBER SUBSCRIPTION & FITNESS PROFILE ── */
        <>
          <div className="card bg-white border-zinc-200/90 shadow-xs">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Subscription</h2>
            {subscription?.isPremium ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-indigo-700">Premium Active ✓</p>
                  {subscription.endDate && (
                    <p className="text-sm text-slate-500">Renews {new Date(subscription.endDate).toLocaleDateString()}</p>
                  )}
                </div>
                <button onClick={openPortal} disabled={portalLoading} className="btn-secondary text-sm py-2 flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> {portalLoading ? 'Loading...' : 'Manage Subscription'}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <p className="font-bold text-slate-900">Free Plan</p>
                  <p className="text-sm text-slate-500">Upgrade to unlock AI coach, trainer &amp; more</p>
                </div>
                <a href="/pricing" className="btn-primary text-sm py-2 flex items-center gap-2">
                  <Crown className="w-4 h-4" /> Upgrade — ₹799/mo
                </a>
              </div>
            )}
          </div>

          <div className="card bg-white border-zinc-200/90 shadow-xs">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Fitness Profile</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Age</label>
                <input id="profile-age" type="number" className="input bg-[#fafafa] border-zinc-200 text-slate-900" value={fitness.age} onChange={(e) => setFitness({ ...fitness, age: e.target.value })} />
              </div>
              <div>
                <label className="label">Gender</label>
                <select className="input bg-[#fafafa] border-zinc-200 text-slate-900 capitalize" value={fitness.gender} onChange={(e) => setFitness({ ...fitness, gender: e.target.value })}>
                  <option value="">Select gender</option>
                  {genders.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Height (cm)</label>
                <input type="number" className="input bg-[#fafafa] border-zinc-200 text-slate-900" value={fitness.height} onChange={(e) => setFitness({ ...fitness, height: e.target.value })} />
              </div>
              <div>
                <label className="label">Weight (kg)</label>
                <input type="number" className="input bg-[#fafafa] border-zinc-200 text-slate-900" value={fitness.weight} onChange={(e) => setFitness({ ...fitness, weight: e.target.value })} />
              </div>
              <div>
                <label className="label">Target Weight (kg)</label>
                <input type="number" className="input bg-[#fafafa] border-zinc-200 text-slate-900" value={fitness.targetWeight} onChange={(e) => setFitness({ ...fitness, targetWeight: e.target.value })} />
              </div>
              <div>
                <label className="label">Goal</label>
                <select className="input bg-[#fafafa] border-zinc-200 text-slate-900 capitalize" value={fitness.goal} onChange={(e) => setFitness({ ...fitness, goal: e.target.value })}>
                  <option value="">Select goal</option>
                  {goals.map((g) => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Activity Level</label>
                <select className="input bg-[#fafafa] border-zinc-200 text-slate-900 capitalize" value={fitness.activityLevel} onChange={(e) => setFitness({ ...fitness, activityLevel: e.target.value })}>
                  {activityLevels.map((a) => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Fitness Level</label>
                <select className="input bg-[#fafafa] border-zinc-200 text-slate-900 capitalize" value={fitness.fitnessLevel} onChange={(e) => setFitness({ ...fitness, fitnessLevel: e.target.value })}>
                  {fitnessLevels.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="label">Workouts per Week: <span className="text-indigo-700 font-bold">{fitness.workoutsPerWeek}</span></label>
              <input type="range" min={1} max={7} className="w-full accent-indigo-600" value={fitness.workoutsPerWeek} onChange={(e) => setFitness({ ...fitness, workoutsPerWeek: Number(e.target.value) })} />
            </div>

            <button
              id="save-fitness-profile"
              onClick={saveFitness}
              disabled={savingFitness}
              className="btn-primary mt-6 flex items-center gap-2 shadow-md shadow-indigo-500/20"
            >
              {savingFitness ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
              {savingFitness ? 'Saving...' : 'Save Fitness Profile'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
