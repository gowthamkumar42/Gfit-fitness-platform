'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Flame, Dumbbell, Clock, ChevronRight, Layers, Target,
  Zap, Award, CheckCircle, Play, Calendar, ShieldCheck,
  X, Check, Pause, RefreshCw, Trophy, Info, Sparkles
} from 'lucide-react';
import Link from 'next/link';

interface TrainingModule {
  id: string;
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  muscleGroup: 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Arms' | 'Core' | 'Full Body';
  durationMinutes: number;
  caloriesBurned: number;
  description: string;
  exercises: { name: string; sets: number; reps: string }[];
}

const MODULES: TrainingModule[] = [
  // ── CHEST MODULES ──
  {
    id: 'mod-chest-beg',
    name: 'Beginner Chest Foundation',
    level: 'Beginner',
    muscleGroup: 'Chest',
    durationMinutes: 30,
    caloriesBurned: 220,
    description: 'Build foundational chest pressing strength and shoulder stability with bodyweight and dumbbell movements.',
    exercises: [
      { name: 'Standard Push-ups (or Knee Push-ups)', sets: 3, reps: '8-12' },
      { name: 'Flat Dumbbell Chest Press', sets: 3, reps: '10-12' },
      { name: 'Incline Dumbbell Flyes', sets: 3, reps: '12' },
      { name: 'Plank Shoulder Taps', sets: 3, reps: '30 secs' },
    ],
  },
  {
    id: 'mod-chest-int',
    name: 'Chest Hypertrophy & Pressing Mastery',
    level: 'Intermediate',
    muscleGroup: 'Chest',
    durationMinutes: 45,
    caloriesBurned: 380,
    description: 'High-volume chest workout targeting upper, mid, and lower pectorals for maximum muscle hypertrophy.',
    exercises: [
      { name: 'Incline Barbell Bench Press', sets: 4, reps: '8-10' },
      { name: 'Flat Dumbbell Press', sets: 3, reps: '10-12' },
      { name: 'Cable Chest Flyes', sets: 3, reps: '12-15' },
      { name: 'Bodyweight Dips / Decline Push-ups', sets: 3, reps: 'To Failure' },
    ],
  },
  {
    id: 'mod-chest-adv',
    name: 'Elite Heavy Chest Power & Overload',
    level: 'Advanced',
    muscleGroup: 'Chest',
    durationMinutes: 50,
    caloriesBurned: 440,
    description: 'Heavy compound barbell pressing combined with weighted dips for elite chest power and density.',
    exercises: [
      { name: 'Heavy Barbell Flat Bench Press', sets: 5, reps: '4-6' },
      { name: 'Weighted Chest Dips', sets: 4, reps: '6-8' },
      { name: 'Incline Dumbbell Press', sets: 4, reps: '8-10' },
      { name: 'Low-to-High Cable Crossovers', sets: 3, reps: '12-15' },
    ],
  },

  // ── BACK MODULES ──
  {
    id: 'mod-back-beg',
    name: 'Beginner Lat & Upper Back Builder',
    level: 'Beginner',
    muscleGroup: 'Back',
    durationMinutes: 35,
    caloriesBurned: 240,
    description: 'Develop lat width, scapular retraction, and spinal alignment with machine and cable pulls.',
    exercises: [
      { name: 'Lat Pulldowns (Wide Grip)', sets: 3, reps: '10-12' },
      { name: 'Seated Cable Row (Neutral Grip)', sets: 3, reps: '10-12' },
      { name: 'One-Arm Dumbbell Rows', sets: 3, reps: '10 per side' },
      { name: 'Back Extensions / Hyperextensions', sets: 3, reps: '12-15' },
    ],
  },
  {
    id: 'mod-back-int',
    name: 'Heavy Back & Bicep Power',
    level: 'Intermediate',
    muscleGroup: 'Back',
    durationMinutes: 50,
    caloriesBurned: 440,
    description: 'Heavy lats, traps, and upper back overload to build a dense V-taper frame.',
    exercises: [
      { name: 'Conventional Barbell Deadlifts', sets: 4, reps: '5-6' },
      { name: 'Lat Pulldowns (Wide Grip)', sets: 4, reps: '8-10' },
      { name: 'Seated Cable Rows', sets: 3, reps: '10-12' },
      { name: 'EZ-Bar Bicep Curls', sets: 3, reps: '10-12' },
    ],
  },
  {
    id: 'mod-back-adv',
    name: 'V-Taper Lat & Trap Destruction',
    level: 'Advanced',
    muscleGroup: 'Back',
    durationMinutes: 55,
    caloriesBurned: 490,
    description: 'Advanced pulling routine featuring weighted pull-ups, heavy rows, and rear delt isolation.',
    exercises: [
      { name: 'Weighted Pull-ups', sets: 4, reps: '6-8' },
      { name: 'T-Bar Corner Rows', sets: 4, reps: '8-10' },
      { name: 'Pendlay Barbell Rows', sets: 4, reps: '8' },
      { name: 'Face Pulls & Dumbbell Shrugs', sets: 4, reps: '15' },
    ],
  },

  // ── LEGS MODULES ──
  {
    id: 'mod-legs-beg',
    name: 'Beginner Lower Body Strength',
    level: 'Beginner',
    muscleGroup: 'Legs',
    durationMinutes: 35,
    caloriesBurned: 270,
    description: 'Master knee and hip hinge mechanics with goblet squats, lunges, and calf work.',
    exercises: [
      { name: 'Dumbbell Goblet Squats', sets: 3, reps: '10-12' },
      { name: 'Walking Dumbbell Lunges', sets: 3, reps: '10 per leg' },
      { name: 'Lying Leg Curls', sets: 3, reps: '12' },
      { name: 'Standing Calf Raises', sets: 3, reps: '15' },
    ],
  },
  {
    id: 'mod-legs-int',
    name: 'Quads & Glutes Destruction',
    level: 'Intermediate',
    muscleGroup: 'Legs',
    durationMinutes: 45,
    caloriesBurned: 410,
    description: 'Intense lower body strength training for leg size, sprint power, and knee stability.',
    exercises: [
      { name: 'Barbell Back Squats', sets: 4, reps: '6-8' },
      { name: 'Romanian Deadlifts (RDL)', sets: 3, reps: '8-10' },
      { name: 'Leg Press', sets: 3, reps: '10-12' },
      { name: 'Standing Calf Raises', sets: 4, reps: '15' },
    ],
  },
  {
    id: 'mod-legs-adv',
    name: 'Heavy Front Squat & Quad Overload',
    level: 'Advanced',
    muscleGroup: 'Legs',
    durationMinutes: 55,
    caloriesBurned: 520,
    description: 'Elite leg hypertrophy routine incorporating heavy front squats, hack presses, and hamstrings.',
    exercises: [
      { name: 'Heavy Barbell Front Squats', sets: 5, reps: '5' },
      { name: 'Hack Squat Machine Press', sets: 4, reps: '8-10' },
      { name: 'Bulgarian Split Squats', sets: 3, reps: '10 per leg' },
      { name: 'Seated Hamstring Leg Curls', sets: 4, reps: '12-15' },
    ],
  },

  // ── SHOULDERS MODULES ──
  {
    id: 'mod-sh-beg',
    name: 'Beginner Shoulder Mobility & Press',
    level: 'Beginner',
    muscleGroup: 'Shoulders',
    durationMinutes: 30,
    caloriesBurned: 210,
    description: 'Build overhead pressing capacity while maintaining joint safety and shoulder health.',
    exercises: [
      { name: 'Seated Dumbbell Shoulder Press', sets: 3, reps: '10-12' },
      { name: 'Dumbbell Lateral Raises', sets: 3, reps: '12-15' },
      { name: 'Dumbbell Front Raises', sets: 3, reps: '12' },
      { name: 'Band Face Pulls', sets: 3, reps: '15' },
    ],
  },
  {
    id: 'mod-sh-int',
    name: '3D Shoulders & Delts Sculpt',
    level: 'Intermediate',
    muscleGroup: 'Shoulders',
    durationMinutes: 40,
    caloriesBurned: 330,
    description: 'Target anterior, lateral, and rear deltoids to create wide 3D shoulder caps.',
    exercises: [
      { name: 'Overhead Barbell Military Press', sets: 4, reps: '8' },
      { name: 'Dumbbell Lateral Raises', sets: 4, reps: '12-15' },
      { name: 'Cable Face Pulls', sets: 3, reps: '15' },
      { name: 'Dumbbell Reverse Flyes', sets: 3, reps: '12' },
    ],
  },
  {
    id: 'mod-sh-adv',
    name: 'Heavy Standing Military & Delt Peak',
    level: 'Advanced',
    muscleGroup: 'Shoulders',
    durationMinutes: 45,
    caloriesBurned: 390,
    description: 'Heavy overhead standing barbell press combined with high-volume lateral cable isolation.',
    exercises: [
      { name: 'Heavy Standing Overhead Barbell Press', sets: 5, reps: '4-6' },
      { name: 'Seated Arnold Dumbbell Press', sets: 4, reps: '8-10' },
      { name: 'Single-Arm Cable Lateral Raises', sets: 4, reps: '12-15' },
      { name: 'Rear Delt Pec Deck Flyes', sets: 4, reps: '15' },
    ],
  },

  // ── ARMS MODULES ──
  {
    id: 'mod-arms-beg',
    name: 'Beginner Biceps & Triceps Blast',
    level: 'Beginner',
    muscleGroup: 'Arms',
    durationMinutes: 30,
    caloriesBurned: 210,
    description: 'Target arm flexors and extensors with high-precision dumbbell and cable exercises.',
    exercises: [
      { name: 'Standing Dumbbell Bicep Curls', sets: 3, reps: '10-12' },
      { name: 'Tricep Rope Pushdowns', sets: 3, reps: '12-15' },
      { name: 'Hammer Curls', sets: 3, reps: '12' },
      { name: 'Bench Dips', sets: 3, reps: '12-15' },
    ],
  },
  {
    id: 'mod-arms-int',
    name: 'Arm Dominance Biceps & Triceps',
    level: 'Intermediate',
    muscleGroup: 'Arms',
    durationMinutes: 40,
    caloriesBurned: 320,
    description: 'Super-set arm volume for peak bicep height and thick horseshoe tricep heads.',
    exercises: [
      { name: 'Skull Crushers (Lying Tricep Ext)', sets: 4, reps: '10-12' },
      { name: 'Dumbbell Hammer Curls', sets: 4, reps: '10-12' },
      { name: 'Tricep Straight Bar Pushdowns', sets: 3, reps: '12-15' },
      { name: 'Concentration Curls', sets: 3, reps: '12' },
    ],
  },
  {
    id: 'mod-arms-adv',
    name: 'Super-set Arm Mass Engine',
    level: 'Advanced',
    muscleGroup: 'Arms',
    durationMinutes: 45,
    caloriesBurned: 370,
    description: 'Intense super-set protocol loading biceps and triceps back-to-back for maximal arm pump.',
    exercises: [
      { name: 'EZ-Bar Preacher Curls', sets: 4, reps: '8-10' },
      { name: 'Weighted Tricep Dips', sets: 4, reps: '8-10' },
      { name: 'Incline Dumbbell Curls', sets: 4, reps: '10-12' },
      { name: 'Overhead Dumbbell Tricep Extension', sets: 4, reps: '10-12' },
    ],
  },

  // ── CORE MODULES ──
  {
    id: 'mod-core-beg',
    name: 'Beginner Core & Ab Strength',
    level: 'Beginner',
    muscleGroup: 'Core',
    durationMinutes: 20,
    caloriesBurned: 160,
    description: 'Build core stability, protect lower back, and activate deep transverse abdominis muscles.',
    exercises: [
      { name: 'Standard Elbow Plank', sets: 3, reps: '45 secs' },
      { name: 'Abdominal Crunches', sets: 3, reps: '15' },
      { name: 'Bicycle Crunches', sets: 3, reps: '20' },
      { name: 'Knee Tuck Leg Raises', sets: 3, reps: '12' },
    ],
  },
  {
    id: 'mod-core-int',
    name: 'Core Shred & Spine Stability',
    level: 'Intermediate',
    muscleGroup: 'Core',
    durationMinutes: 25,
    caloriesBurned: 210,
    description: 'Deep abdominal wall strengthening, anti-rotation core work, and lower back protection.',
    exercises: [
      { name: 'Hanging Leg Raises', sets: 3, reps: '12-15' },
      { name: 'Ab Wheel Rollouts', sets: 3, reps: '10' },
      { name: 'Russian Twists (Weighted)', sets: 3, reps: '20' },
      { name: 'Side Plank Holds', sets: 3, reps: '30s per side' },
    ],
  },
  {
    id: 'mod-core-adv',
    name: 'Hanging Ab & Oblique Overload',
    level: 'Advanced',
    muscleGroup: 'Core',
    durationMinutes: 30,
    caloriesBurned: 260,
    description: 'Elite gymnastic core movements, hanging toes-to-bar, and heavy cable woodchoppers.',
    exercises: [
      { name: 'Hanging Toes-To-Bar', sets: 4, reps: '10-12' },
      { name: 'Ab Wheel Rollouts (Full Extension)', sets: 4, reps: '12' },
      { name: 'Cable Diagonal Woodchoppers', sets: 3, reps: '15 per side' },
      { name: 'Dragon Flag Holds / Negatives', sets: 3, reps: '6-8' },
    ],
  },

  // ── FULL BODY MODULES ──
  {
    id: 'mod-fb-beg',
    name: 'Beginner Full-Body Foundation',
    level: 'Beginner',
    muscleGroup: 'Full Body',
    durationMinutes: 35,
    caloriesBurned: 260,
    description: 'Essential compound movements for overall strength, posture alignment, and motor control.',
    exercises: [
      { name: 'Goblet Squats', sets: 3, reps: '10-12' },
      { name: 'Push-ups (or Knee Push-ups)', sets: 3, reps: '8-12' },
      { name: 'Dumbbell Bent-Over Rows', sets: 3, reps: '10-12' },
      { name: 'Plank Hold', sets: 3, reps: '45 secs' },
    ],
  },
  {
    id: 'mod-fb-int',
    name: 'Athletic Recomp Full-Body Engine',
    level: 'Intermediate',
    muscleGroup: 'Full Body',
    durationMinutes: 45,
    caloriesBurned: 390,
    description: 'Total body strength circuit targeting major muscle groups for high calorie burn and muscle retention.',
    exercises: [
      { name: 'Barbell Back Squats', sets: 4, reps: '8' },
      { name: 'Flat Dumbbell Press', sets: 4, reps: '8-10' },
      { name: 'Lat Pulldowns', sets: 4, reps: '10' },
      { name: 'Dumbbell Shoulder Press', sets: 3, reps: '10' },
    ],
  },
  {
    id: 'mod-fb-adv',
    name: 'Posterior Chain & Deadlift Specialization',
    level: 'Advanced',
    muscleGroup: 'Full Body',
    durationMinutes: 55,
    caloriesBurned: 480,
    description: 'Elite powerlifting and posterior strength training for maximal pull capacity and total athletic power.',
    exercises: [
      { name: 'Sumo or Conventional Deadlift', sets: 5, reps: '3-5' },
      { name: 'Barbell Hip Thrusts', sets: 4, reps: '8-10' },
      { name: 'Good Mornings', sets: 3, reps: '10' },
      { name: 'Hamstring Leg Curls', sets: 4, reps: '12' },
    ],
  },
];

const levels = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
const muscleGroups = ['All Muscles', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Full Body'];

interface PlanDay {
  day: number;
  dayName: string;
  workout: any;
  focus: string;
}

interface PlanSummary {
  goal: string;
  difficulty: string;
  workoutsPerWeek: number;
  estimatedWeeklyCalories: number;
  bmi: string;
}

export default function TrainingPage() {
  const [activeTab, setActiveTab] = useState<'modules' | 'schedule'>('modules');

  // Module Filters
  const [selectedLevel, setSelectedLevel] = useState('All Levels');
  const [selectedMuscle, setSelectedMuscle] = useState('All Muscles');

  // Weekly Schedule Data
  const [plan, setPlan] = useState<PlanDay[]>([]);
  const [summary, setSummary] = useState<PlanSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // ── MODAL STATES ──
  // 1. Detail View Modal
  const [detailModule, setDetailModule] = useState<TrainingModule | null>(null);

  // 2. Active Live Workout Session State
  const [activeSession, setActiveSession] = useState<{
    module: TrainingModule;
    elapsedSeconds: number;
    isPaused: boolean;
    completedSets: Record<string, boolean>; // e.g. "ex-0-set-1": true
  } | null>(null);

  // 3. Session Completed Celebration Screen
  const [sessionCompleted, setSessionCompleted] = useState<{
    moduleName: string;
    totalTimeStr: string;
    caloriesBurned: number;
    totalSets: number;
  } | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Weekly Schedule Fetch
  useEffect(() => {
    api.get('/api/workouts/plan')
      .then(({ data }) => {
        setPlan(data.plan);
        setSummary(data.summary);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Live Timer Stopwatch Effect
  useEffect(() => {
    if (activeSession && !activeSession.isPaused) {
      timerRef.current = setInterval(() => {
        setActiveSession((prev) => {
          if (!prev || prev.isPaused) return prev;
          return { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 };
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeSession?.isPaused, !!activeSession]);

  const filteredModules = useMemo(() => {
    return MODULES.filter((m) => {
      const matchLevel = selectedLevel === 'All Levels' || m.level === selectedLevel;
      const matchMuscle = selectedMuscle === 'All Muscles' || m.muscleGroup === selectedMuscle;
      return matchLevel && matchMuscle;
    });
  }, [selectedLevel, selectedMuscle]);

  // Format stopwatch string e.g. 05:23 or 01:15:30
  const formatTime = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Start Live Session Action
  const handleStartLiveSession = (mod: TrainingModule) => {
    setDetailModule(null); // close detail modal if open
    setActiveSession({
      module: mod,
      elapsedSeconds: 0,
      isPaused: false,
      completedSets: {},
    });
    toast.success(`🚀 Live Workout Session Started: ${mod.name}!`);
  };

  // Toggle set completion checkbox
  const handleToggleSet = (exIdx: number, setIdx: number) => {
    if (!activeSession) return;
    const key = `ex-${exIdx}-set-${setIdx}`;
    const nextVal = !activeSession.completedSets[key];

    setActiveSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        completedSets: {
          ...prev.completedSets,
          [key]: nextVal,
        },
      };
    });

    if (nextVal) {
      toast.success(`🎯 Set ${setIdx} Completed! Take rest.`);
    }
  };

  // Calculate live calories burned
  const getLiveCalories = () => {
    if (!activeSession) return 0;
    const { module, elapsedSeconds } = activeSession;
    const totalModuleSecs = module.durationMinutes * 60;
    const rate = module.caloriesBurned / totalModuleSecs;
    return Math.round(elapsedSeconds * rate);
  };

  // Count completed sets
  const getCompletedSetsCount = () => {
    if (!activeSession) return 0;
    return Object.values(activeSession.completedSets).filter(Boolean).length;
  };

  const getTotalSetsCount = () => {
    if (!activeSession) return 0;
    return activeSession.module.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  };

  // Finish & Save Live Session
  const handleFinishLiveSession = async () => {
    if (!activeSession) return;
    const { module, elapsedSeconds } = activeSession;
    const totalTimeStr = formatTime(elapsedSeconds);
    const calories = getLiveCalories() || 50;
    const durationMin = Math.max(1, Math.round(elapsedSeconds / 60));
    const completedSets = getCompletedSetsCount();

    try {
      await api.post('/api/logs/workout', {
        workoutId: module.id,
        workoutName: module.name,
        muscleGroup: module.muscleGroup,
        durationMinutes: durationMin,
        caloriesBurned: calories,
        notes: `Completed Live Training Module: ${module.name} (${completedSets} sets checked in ${totalTimeStr}).`,
      });

      setSessionCompleted({
        moduleName: module.name,
        totalTimeStr,
        caloriesBurned: calories,
        totalSets: completedSets,
      });

      setActiveSession(null);
      toast.success(`🎉 Workout Session Saved & Logged! Great job!`);
    } catch {
      toast.error('Failed to auto-save workout session log.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* ── TOP BANNER & TAB TOGGLE ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase flex items-center gap-2">
            <Flame className="w-8 h-8 text-indigo-600 fill-indigo-600/20" /> Training Hub
          </h1>
          <p className="text-xs text-indigo-700 font-semibold mt-0.5">
            Structured modules by difficulty level & muscle group or your weekly personal schedule
          </p>
        </div>

        <div className="flex bg-slate-200/70 p-1 rounded-2xl border border-slate-300/60">
          <button
            onClick={() => setActiveTab('modules')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'modules'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" /> Training Modules ({MODULES.length})
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'schedule'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4 text-amber-500" /> Weekly Schedule
          </button>
        </div>
      </div>

      {/* ── VIEW 1: TRAINING MODULES (LEVEL & MUSCLE BASED) ── */}
      {activeTab === 'modules' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Filters Bar */}
          <div className="space-y-3">
            {/* Level Selector */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">Level:</span>
              {levels.map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setSelectedLevel(lvl)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    selectedLevel === lvl
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-zinc-200'
                  }`}
                >
                  {lvl === 'Beginner' && '🟢 '}
                  {lvl === 'Intermediate' && '🟡 '}
                  {lvl === 'Advanced' && '🔴 '}
                  {lvl}
                </button>
              ))}
            </div>

            {/* Muscle Selector */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">Muscle:</span>
              {muscleGroups.map((mg) => (
                <button
                  key={mg}
                  onClick={() => setSelectedMuscle(mg)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                    selectedMuscle === mg
                      ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/20'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-zinc-200'
                  }`}
                >
                  {mg}
                </button>
              ))}
            </div>
          </div>

          {/* Active Filters Result Count */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Showing <strong className="text-indigo-700 font-bold">{filteredModules.length}</strong> modules matching filter ({selectedLevel} · {selectedMuscle})</span>
            {(selectedLevel !== 'All Levels' || selectedMuscle !== 'All Muscles') && (
              <button
                onClick={() => { setSelectedLevel('All Levels'); setSelectedMuscle('All Muscles'); }}
                className="text-rose-600 hover:text-rose-700 font-bold"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Modules Cards Grid */}
          {filteredModules.length === 0 ? (
            <div className="card text-center py-16 bg-white border-zinc-200 rounded-3xl">
              <Dumbbell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm font-medium">No training modules found for this filter combination.</p>
              <button
                onClick={() => { setSelectedLevel('All Levels'); setSelectedMuscle('All Muscles'); }}
                className="btn-secondary text-xs mt-3 px-4 py-2"
              >
                Show All Modules
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredModules.map((mod) => (
                <div
                  key={mod.id}
                  className="bg-white border border-zinc-200/90 hover:border-indigo-500/40 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 hover:shadow-lg group shadow-xs"
                >
                  <div className="space-y-4">
                    {/* Level & Muscle Tags */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase border ${
                          mod.level === 'Beginner'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : mod.level === 'Intermediate'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {mod.level}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {mod.muscleGroup}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-semibold">
                          <Clock className="w-3.5 h-3.5 text-indigo-600" /> {mod.durationMinutes} min
                        </span>
                        <span className="flex items-center gap-1 font-semibold">
                          <Flame className="w-3.5 h-3.5 text-orange-500" /> {mod.caloriesBurned} kcal
                        </span>
                      </div>
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h3
                        onClick={() => setDetailModule(mod)}
                        className="font-extrabold text-lg text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug cursor-pointer"
                      >
                        {mod.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{mod.description}</p>
                    </div>

                    {/* Exercises Preview List */}
                    <div
                      onClick={() => setDetailModule(mod)}
                      className="bg-[#fafafa] p-3.5 rounded-2xl border border-zinc-200/80 space-y-2 text-xs cursor-pointer hover:bg-slate-100/70 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                        <span>Included Exercises ({mod.exercises.length}):</span>
                        <span className="text-indigo-700 flex items-center gap-0.5">Click for details <ChevronRight className="w-3 h-3" /></span>
                      </div>
                      <div className="space-y-1.5">
                        {mod.exercises.map((ex, idx) => (
                          <div key={idx} className="flex items-center justify-between text-slate-700">
                            <span className="font-semibold text-slate-800 truncate">{ex.name}</span>
                            <span className="text-indigo-700 font-bold text-[11px] shrink-0 ml-2">{ex.sets} Sets × {ex.reps}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card CTA Buttons */}
                  <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      onClick={() => setDetailModule(mod)}
                      className="btn-secondary py-2.5 px-4 text-xs font-semibold flex items-center gap-1"
                    >
                      <Info className="w-3.5 h-3.5 text-slate-500" /> View Details
                    </button>
                    <button
                      onClick={() => handleStartLiveSession(mod)}
                      className="btn-primary py-2.5 px-5 text-xs font-extrabold uppercase tracking-wider shadow-md shadow-indigo-500/20 flex items-center gap-2"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" /> Start Module
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── VIEW 2: MY WEEKLY SCHEDULE ── */}
      {activeTab === 'schedule' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Summary Banner */}
          {summary && (
            <div className="card bg-white border-zinc-200">
              <h2 className="text-xl font-bold text-slate-900 mb-4">Your AI Personal Workout Profile</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#fafafa] p-4 rounded-2xl border border-zinc-200">
                <div className="text-center">
                  <p className="text-2xl font-black text-indigo-600 capitalize">{summary.goal.replace(/_/g, ' ')}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1">Goal</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-indigo-600 capitalize">{summary.difficulty}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1">Level</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-indigo-600">{summary.workoutsPerWeek}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1">Days/Week</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-indigo-600">~{summary.estimatedWeeklyCalories}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1">Kcal/Week</p>
                </div>
              </div>
              {summary.bmi && (
                <p className="text-xs text-slate-500 mt-4">
                  BMI Score: <span className="text-indigo-700 font-bold">{summary.bmi}</span>
                  {' · '}
                  <span className="text-slate-700">
                    {Number(summary.bmi) < 18.5 ? 'Underweight' : Number(summary.bmi) < 25 ? 'Normal weight' : Number(summary.bmi) < 30 ? 'Overweight' : 'Obese'}
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Week Plan Cards */}
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-4">Weekly Training Routine</h3>
            <div className="space-y-4">
              {plan.map((day) => (
                <div key={day.day} className="card bg-white border-zinc-200 hover:border-indigo-500/40 transition-all duration-300 shadow-xs">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Day</span>
                      <span className="text-xl font-black text-indigo-600">{day.day}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-slate-600 text-xs">{day.dayName}</p>
                        <span className="badge-emerald capitalize text-xs">{day.focus}</span>
                      </div>
                      <p className="font-bold text-lg text-slate-900">{day.workout.name}</p>
                      <div className="flex items-center gap-4 mt-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-medium">
                          <Clock className="w-3.5 h-3.5 text-indigo-600" /> {day.workout.durationMinutes} min
                        </span>
                        <span className="flex items-center gap-1 font-medium">
                          <Flame className="w-3.5 h-3.5 text-orange-500" /> {day.workout.caloriesBurned} kcal
                        </span>
                        <span className="flex items-center gap-1 font-medium">
                          <Dumbbell className="w-3.5 h-3.5 text-indigo-600" /> {day.workout.exercises?.length} exercises
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/dashboard/workouts`}
                      className="btn-secondary text-xs py-2.5 px-4 flex items-center gap-1 shrink-0"
                    >
                      View <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 1: MODULE WORKOUT DETAILS ── */}
      {detailModule && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 w-full max-w-xl shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase border ${
                    detailModule.level === 'Beginner'
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : detailModule.level === 'Intermediate'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {detailModule.level}
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {detailModule.muscleGroup}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">{detailModule.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{detailModule.description}</p>
              </div>

              <button
                onClick={() => setDetailModule(null)}
                className="w-8 h-8 rounded-full bg-slate-100 border border-zinc-200 flex items-center justify-center text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Specs */}
            <div className="grid grid-cols-2 gap-3 bg-[#fafafa] p-3.5 rounded-2xl border border-zinc-200">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Estimated Time</p>
                  <p className="text-sm font-bold text-slate-900">{detailModule.durationMinutes} Minutes</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Est. Calories Burned</p>
                  <p className="text-sm font-bold text-slate-900">{detailModule.caloriesBurned} kcal</p>
                </div>
              </div>
            </div>

            {/* Included Exercises Full List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Full Exercise Routine ({detailModule.exercises.length} Exercises)
              </h4>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {detailModule.exercises.map((ex, i) => (
                  <div key={i} className="p-3 bg-[#fafafa] border border-zinc-200 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{ex.name}</p>
                      <p className="text-xs text-slate-500">Targeting {detailModule.muscleGroup}</p>
                    </div>
                    <span className="badge-emerald text-xs font-bold px-3 py-1">
                      {ex.sets} Sets × {ex.reps} Reps
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex gap-3">
              <button
                onClick={() => setDetailModule(null)}
                className="btn-secondary flex-1 py-3 text-xs font-bold"
              >
                Close
              </button>
              <button
                onClick={() => handleStartLiveSession(detailModule)}
                className="btn-primary flex-1 py-3 text-xs font-extrabold uppercase tracking-wider shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-white" /> Start Live Workout Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: INTERACTIVE LIVE WORKOUT SESSION (WITH STOPWATCH & CHECKBOXES) ── */}
      {activeSession && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-zinc-200 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden my-auto max-h-[95vh] flex flex-col animate-in zoom-in-95 duration-200">
            
            {/* Live Top Timer Bar */}
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-indigo-400 animate-pulse" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold text-indigo-400 uppercase tracking-widest block">Active Session</span>
                  <h3 className="text-lg font-black text-white leading-tight truncate max-w-xs">{activeSession.module.name}</h3>
                </div>
              </div>

              {/* Stopwatch Counter */}
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Elapsed Time</p>
                  <p className="text-2xl font-black font-mono text-indigo-400">{formatTime(activeSession.elapsedSeconds)}</p>
                </div>

                <div className="text-right hidden sm:block">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Calories</p>
                  <p className="text-xl font-black text-amber-400">~{getLiveCalories()} kcal</p>
                </div>

                <button
                  onClick={() => setActiveSession((prev) => prev ? { ...prev, isPaused: !prev.isPaused } : null)}
                  className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center"
                  title={activeSession.isPaused ? 'Resume Session' : 'Pause Session'}
                >
                  {activeSession.isPaused ? <Play className="w-4 h-4 text-indigo-400 fill-indigo-400" /> : <Pause className="w-4 h-4 text-amber-400" />}
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="bg-slate-100 px-6 py-2 border-b border-zinc-200 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">
                Progress: <strong className="text-indigo-700">{getCompletedSetsCount()}</strong> / {getTotalSetsCount()} Sets Checked
              </span>
              <div className="w-48 bg-slate-200 rounded-full h-2 overflow-hidden ml-4 flex-1 max-w-xs">
                <div
                  className="bg-indigo-600 h-full transition-all duration-300"
                  style={{ width: `${(getCompletedSetsCount() / (getTotalSetsCount() || 1)) * 100}%` }}
                />
              </div>
            </div>

            {/* Live Exercises & Set Checkboxes List */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 scrollbar-none">
              <p className="text-xs text-slate-500 font-semibold">
                Click the checkbox <strong className="text-indigo-700">[ ✓ ]</strong> next to each set as you complete it during your workout:
              </p>

              {activeSession.module.exercises.map((ex, exIdx) => (
                <div key={exIdx} className="bg-[#fafafa] border border-zinc-200/90 rounded-2xl p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between border-b border-zinc-200/80 pb-2">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <Dumbbell className="w-4 h-4 text-indigo-600" /> {ex.name}
                      </h4>
                      <p className="text-[11px] text-slate-500">Target: {ex.sets} Sets × {ex.reps} Reps</p>
                    </div>
                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                      Exercise {exIdx + 1} of {activeSession.module.exercises.length}
                    </span>
                  </div>

                  {/* Set-by-Set Checkboxes Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                    {Array.from({ length: ex.sets }).map((_, setIdx) => {
                      const setNum = setIdx + 1;
                      const key = `ex-${exIdx}-set-${setNum}`;
                      const isDone = Boolean(activeSession.completedSets[key]);

                      return (
                        <div
                          key={setNum}
                          onClick={() => handleToggleSet(exIdx, setNum)}
                          className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer select-none ${
                            isDone
                              ? 'bg-indigo-50 border-indigo-400 text-indigo-900 ring-1 ring-indigo-400/50'
                              : 'bg-white border-zinc-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs ${
                              isDone ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : setNum}
                            </div>
                            <span className="font-bold text-xs">Set {setNum}</span>
                          </div>

                          <span className={`text-[11px] font-semibold ${isDone ? 'text-indigo-700 font-bold' : 'text-slate-400'}`}>
                            {isDone ? 'DONE ✓' : `${ex.reps} Reps`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Actions Bar */}
            <div className="p-4 border-t border-slate-100 bg-[#fafafa] flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  if (confirm('Cancel this active workout session?')) {
                    setActiveSession(null);
                    toast('Workout session cancelled');
                  }
                }}
                className="btn-danger py-3 px-4 text-xs font-bold"
              >
                Cancel Session
              </button>

              <button
                onClick={handleFinishLiveSession}
                className="btn-primary py-3 px-6 text-xs font-extrabold uppercase tracking-wider shadow-md shadow-indigo-500/20 flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" /> Finish & Save Workout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: WORKOUT COMPLETED VICTORY CELEBRATION ── */}
      {sessionCompleted && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 w-full max-w-md shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-full bg-indigo-100 border border-indigo-300 flex items-center justify-center mx-auto shadow-md shadow-indigo-500/20 animate-bounce">
              <Trophy className="w-10 h-10 text-indigo-600" />
            </div>

            <div>
              <span className="text-xs font-extrabold text-indigo-600 uppercase tracking-widest block mb-1">Session Complete!</span>
              <h3 className="text-2xl font-black text-slate-900">{sessionCompleted.moduleName}</h3>
              <p className="text-xs text-slate-500 mt-1">Your workout data has been logged to your progress analytics.</p>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-[#fafafa] p-4 rounded-2xl border border-zinc-200">
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Time</p>
                <p className="text-base font-black text-indigo-600 mt-0.5">{sessionCompleted.totalTimeStr}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Calories</p>
                <p className="text-base font-black text-orange-500 mt-0.5">{sessionCompleted.caloriesBurned} kcal</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Sets Done</p>
                <p className="text-base font-black text-indigo-600 mt-0.5">{sessionCompleted.totalSets}</p>
              </div>
            </div>

            <button
              onClick={() => setSessionCompleted(null)}
              className="btn-primary w-full py-3.5 text-xs font-extrabold uppercase tracking-wider shadow-md shadow-indigo-500/20"
            >
              Done & Return to Hub
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
