'use client';

import React, { useState, useMemo } from 'react';
import Model, { IExerciseData, ModelType } from 'react-body-highlighter';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Dumbbell } from 'lucide-react';

export interface WorkoutLogItem {
  id: string;
  date: string | Date;
  workoutName: string;
  durationMinutes: number;
  muscleGroup: string;
  notes?: string;
}

interface Props {
  workoutLogs: WorkoutLogItem[];
}

const MUSCLE_LABEL: Record<string, string> = {
  chest: 'Chest',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  core: 'Core / Abs',
  back: 'Back / Lats',
  glutes: 'Glutes',
  legs: 'Quads / Hamstrings',
  calves: 'Calves',
};

// Map our muscle group keys → react-body-highlighter muscle IDs
function muscleGroupToLibraryMuscles(mg: string): string[] {
  const g = mg.toLowerCase();
  if (g.includes('chest') || g.includes('pec'))
    return ['chest', 'front-deltoids'];
  if (g.includes('shoulder') || g.includes('delt'))
    return ['front-deltoids', 'back-deltoids', 'trapezius'];
  if (g.includes('bicep'))
    return ['biceps'];
  if (g.includes('tricep'))
    return ['triceps'];
  if (g.includes('forearm'))
    return ['forearm'];
  if (g.includes('back') || g.includes('lat'))
    return ['upper-back', 'lower-back', 'trapezius'];
  if (g.includes('core') || g.includes('ab'))
    return ['abs', 'obliques'];
  if (g.includes('glute'))
    return ['gluteal'];
  if (g.includes('leg') || g.includes('quad') || g.includes('hamstring'))
    return ['quadriceps', 'hamstring', 'adductor'];
  if (g.includes('calf') || g.includes('calves'))
    return ['calves', 'left-soleus', 'right-soleus'];
  if (g.includes('full body') || g.includes('fullbody'))
    return ['chest', 'biceps', 'triceps', 'forearm', 'abs', 'obliques',
      'quadriceps', 'hamstring', 'calves', 'trapezius', 'upper-back',
      'lower-back', 'front-deltoids', 'back-deltoids', 'gluteal', 'adductor'];
  if (g.includes('arm'))
    return ['biceps', 'triceps', 'forearm'];
  return [];
}

// Map our internal muscle key → library muscle ids (for badge frequency)
function countLabel(key: string): string[] {
  const map: Record<string, string[]> = {
    chest: ['chest'],
    shoulders: ['front-deltoids', 'back-deltoids'],
    biceps: ['biceps'],
    triceps: ['triceps'],
    forearms: ['forearm'],
    core: ['abs', 'obliques'],
    back: ['upper-back', 'lower-back', 'trapezius'],
    glutes: ['gluteal'],
    legs: ['quadriceps', 'hamstring'],
    calves: ['calves'],
  };
  return map[key] ?? [];
}

export default function TrainingFrequencyHeatmap({ workoutLogs }: Props) {
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'all'>('week');
  const [tfLabel, setTfLabel] = useState<'This Week' | 'This Month' | 'All Time'>('This Week');
  const [showDropdown, setShowDropdown] = useState(false);

  const TF_OPTIONS = [
    { label: 'This Week' as const, key: 'week' as const },
    { label: 'This Month' as const, key: 'month' as const },
    { label: 'All Time' as const, key: 'all' as const },
  ];

  // Filter logs by timeframe
  const filtered = useMemo(() => {
    const now = new Date();
    return workoutLogs.filter((l) => {
      const d = new Date(l.date);
      if (timeframe === 'week') {
        const c = new Date(now); c.setDate(now.getDate() - 7); return d >= c;
      }
      if (timeframe === 'month') {
        const c = new Date(now); c.setMonth(now.getMonth() - 1); return d >= c;
      }
      return true;
    });
  }, [workoutLogs, timeframe]);

  // Build IExerciseData[] for the library — one entry per workout log
  const exerciseData: IExerciseData[] = useMemo(() => {
    return filtered
      .map((log) => {
        const muscles = muscleGroupToLibraryMuscles(log.muscleGroup || '');
        if (!muscles.length) return null;
        return {
          name: log.workoutName || log.muscleGroup || 'Workout',
          muscles: muscles as any[],
        } as IExerciseData;
      })
      .filter(Boolean) as IExerciseData[];
  }, [filtered]);

  // Compute counts per our internal muscle keys (for badges)
  const counts = useMemo(() => {
    const c: Record<string, number> = Object.fromEntries(Object.keys(MUSCLE_LABEL).map(k => [k, 0]));
    filtered.forEach((l) => {
      const mg = (l.muscleGroup || '').toLowerCase();
      if (mg.includes('chest') || mg.includes('pec'))              c.chest++;
      if (mg.includes('shoulder') || mg.includes('delt'))          c.shoulders++;
      if (mg.includes('bicep'))                                     c.biceps++;
      if (mg.includes('arm') && !mg.includes('forearm'))           { c.biceps++; c.triceps++; }
      if (mg.includes('tricep'))                                    c.triceps++;
      if (mg.includes('forearm'))                                   c.forearms++;
      if (mg.includes('back') || mg.includes('lat'))               c.back++;
      if (mg.includes('core') || mg.includes('ab'))                c.core++;
      if (mg.includes('glute'))                                     c.glutes++;
      if (mg.includes('leg') || mg.includes('quad') || mg.includes('hamstring')) c.legs++;
      if (mg.includes('calf') || mg.includes('calves'))            c.calves++;
      if (mg.includes('full body') || mg.includes('fullbody'))     Object.keys(c).forEach(k => c[k]++);
    });
    return c;
  }, [filtered]);

  // Blue gradient scale — index = frequency (1=light, 4=dark)
  const highlightedColors = ['#93c5fd', '#60a5fa', '#3b82f6', '#2563eb', '#1d4ed8'];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-slate-900">Training Frequency</h3>
        <div className="relative">
          <button
            onClick={() => setShowDropdown(p => !p)}
            className="flex items-center gap-1.5 text-sm text-slate-500 font-semibold bg-[#fafafa] border border-zinc-200 px-3 py-1.5 rounded-xl hover:bg-slate-100 transition-all"
          >
            {tfLabel}
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
          </button>
          <AnimatePresence>
            {showDropdown && (
              <motion.div
                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="absolute right-0 top-10 bg-white border border-zinc-200 rounded-xl shadow-xl z-20 min-w-[130px] overflow-hidden"
              >
                {TF_OPTIONS.map(opt => (
                  <button key={opt.key}
                    onClick={() => { setTimeframe(opt.key); setTfLabel(opt.label); setShowDropdown(false); }}
                    className={`w-full text-left px-4 py-2.5 text-xs font-bold transition-colors ${
                      tfLabel === opt.label ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-[#fafafa] text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Body figures using react-body-highlighter */}
      <div className="flex justify-center items-center gap-4 py-6 bg-white rounded-2xl border border-slate-100">
        {/* FRONT (anterior) */}
        <div className="flex flex-col items-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Front</p>
          <Model
            data={exerciseData}
            style={{ width: '140px' }}
            bodyColor="#c8d4de"
            highlightedColors={highlightedColors}
            type={ModelType.ANTERIOR}
          />
        </div>

        {/* BACK (posterior) */}
        <div className="flex flex-col items-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Back</p>
          <Model
            data={exerciseData}
            style={{ width: '140px' }}
            bodyColor="#c8d4de"
            highlightedColors={highlightedColors}
            type={ModelType.POSTERIOR}
          />
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-3">
        <span className="text-xs font-bold text-slate-600">High</span>
        <div className="flex gap-1">
          {['#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#c8d4de'].map((c, i) => (
            <span key={i} className="w-6 h-3 rounded-full inline-block" style={{ backgroundColor: c }} />
          ))}
        </div>
        <span className="text-xs font-bold text-slate-600">Low</span>
      </div>

      {/* Muscle badges */}
      <div className="mt-4 flex flex-wrap gap-2">
        {Object.entries(counts)
          .filter(([, v]) => v > 0)
          .sort(([, a], [, b]) => b - a)
          .map(([key, count]) => {
            const max = Math.max(...Object.values(counts), 1);
            const ratio = count / max;
            const color = ratio > 0.75 ? '#1d4ed8' : ratio > 0.5 ? '#2563eb' : ratio > 0.25 ? '#3b82f6' : '#93c5fd';
            return (
              <span key={key}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                style={{ backgroundColor: color + '18', borderColor: color + '55', color }}
              >
                <Dumbbell className="w-3 h-3" />
                {MUSCLE_LABEL[key]}
                <span className="bg-white/70 px-1 rounded-full">{count}×</span>
              </span>
            );
          })}
        {Object.values(counts).every(c => c === 0) && (
          <span className="text-xs text-slate-400 italic">No workouts logged in this period yet.</span>
        )}
      </div>
    </div>
  );
}
