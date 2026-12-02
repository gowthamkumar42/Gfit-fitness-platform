'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Dumbbell, Clock, Flame, ArrowLeft, Play, Square,
  CheckCircle, RotateCcw, Pause, ChevronRight, Trophy
} from 'lucide-react';
import Link from 'next/link';

export default function WorkoutDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [workout, setWorkout] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Timer state
  const [timerState, setTimerState] = useState<'idle' | 'running' | 'paused' | 'done'>('idle');
  const [elapsed, setElapsed] = useState(0); // seconds
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Log modal state
  const [showLogModal, setShowLogModal] = useState(false);
  const [notes, setNotes] = useState('');
  const [logging, setLogging] = useState(false);

  // Exercise Detail Modal
  const [selectedExercise, setSelectedExercise] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'instructions' | 'records'>('instructions');

  useEffect(() => {
    api.get(`/api/workouts/${id}`)
      .then(({ data }) => setWorkout(data.workout))
      .catch(() => router.push('/dashboard/workouts'))
      .finally(() => setLoading(false));
  }, [id]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const startTimer = () => {
    setTimerState('running');
    setElapsed(0);
    intervalRef.current = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
  };

  const pauseTimer = () => {
    setTimerState('paused');
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const resumeTimer = () => {
    setTimerState('running');
    intervalRef.current = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
  };

  const stopTimer = () => {
    setTimerState('done');
    if (intervalRef.current) clearInterval(intervalRef.current);
    setShowLogModal(true);
  };

  const resetTimer = () => {
    setTimerState('idle');
    setElapsed(0);
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const elapsedMinutes = Math.max(1, Math.round(elapsed / 60));
  const estimatedCalories = workout
    ? Math.round(workout.caloriesBurned * (elapsedMinutes / workout.durationMinutes))
    : 0;

  const handleLog = async () => {
    setLogging(true);
    try {
      await api.post('/api/logs/workout', {
        workoutId: workout.id || workout._id,
        workoutName: workout.name,
        muscleGroup: workout.muscleGroup,
        durationMinutes: elapsedMinutes,
        caloriesBurned: estimatedCalories,
        notes,
      });
      toast.success('Workout logged! Great job! 🎉');
      setShowLogModal(false);
      router.push('/dashboard/progress');
    } catch {
      toast.error('Failed to log workout.');
    } finally {
      setLogging(false);
    }
  };

  if (loading) return <div className="skeleton h-96 rounded-2xl" />;
  if (!workout) return null;

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/dashboard/workouts" className="flex items-center gap-2 text-slate-400 hover:text-slate-700 transition-colors w-fit text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Workouts
      </Link>

      {/* Header */}
      <div className="card">
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="badge-emerald capitalize">{workout.muscleGroup?.replace('_', ' ')}</span>
          <span className="badge-cyan capitalize">{workout.difficulty}</span>
          {workout.isCustom && <span className="badge-amber">Custom</span>}
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">{workout.name}</h1>
        <p className="text-slate-500 text-sm mb-4">{workout.description}</p>

        <div className="flex gap-6">
          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <Clock className="w-4 h-4 text-indigo-500" /> {workout.durationMinutes} min
          </div>
          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <Flame className="w-4 h-4 text-orange-500" /> ~{workout.caloriesBurned} kcal
          </div>
          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <Dumbbell className="w-4 h-4 text-cyan-500" /> {workout.exercises?.length} exercises
          </div>
        </div>
      </div>

      {/* ── WORKOUT TIMER ── */}
      <div className={`card border-2 transition-all duration-500 ${
        timerState === 'running' ? 'border-indigo-400 shadow-lg shadow-indigo-100' :
        timerState === 'paused'  ? 'border-amber-400 shadow-lg shadow-amber-100' :
        timerState === 'done'    ? 'border-cyan-400 shadow-lg shadow-cyan-100' :
        'border-zinc-200'
      }`}>
        <div className="text-center">
          {/* Status label */}
          <div className="flex items-center justify-center gap-2 mb-4">
            {timerState === 'idle' && <span className="text-sm text-slate-400 font-medium">Ready to start?</span>}
            {timerState === 'running' && (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                Workout in progress
              </span>
            )}
            {timerState === 'paused' && <span className="text-sm font-semibold text-amber-600">⏸ Paused</span>}
            {timerState === 'done' && (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-cyan-600">
                <Trophy className="w-4 h-4" /> Workout complete!
              </span>
            )}
          </div>

          {/* Timer display */}
          <div className={`text-7xl font-black tracking-tight mb-2 ${
            timerState === 'running' ? 'text-indigo-600 animate-timer-pulse' :
            timerState === 'paused'  ? 'text-amber-500' :
            timerState === 'done'    ? 'text-cyan-600' :
            'text-slate-300'
          }`}>
            {formatTime(elapsed)}
          </div>

          {/* Live kcal estimate */}
          {timerState !== 'idle' && (
            <p className="text-sm text-slate-500 mb-6">
              ~<span className="font-bold text-orange-500">{estimatedCalories}</span> kcal burned so far
            </p>
          )}

          {/* Timer controls */}
          <div className="flex items-center justify-center gap-3 mt-4">
            {timerState === 'idle' && (
              <button
                id="start-workout-btn"
                onClick={startTimer}
                className="btn-primary px-10 py-3.5 text-base"
              >
                <Play className="w-5 h-5" /> Start Workout
              </button>
            )}

            {timerState === 'running' && (
              <>
                <button
                  id="pause-timer-btn"
                  onClick={pauseTimer}
                  className="btn-secondary px-6 py-3"
                >
                  <Pause className="w-5 h-5" /> Pause
                </button>
                <button
                  id="finish-workout-btn"
                  onClick={stopTimer}
                  className="btn-primary px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500"
                >
                  <CheckCircle className="w-5 h-5" /> Finish & Log
                </button>
              </>
            )}

            {timerState === 'paused' && (
              <>
                <button
                  id="reset-timer-btn"
                  onClick={resetTimer}
                  className="btn-danger px-5 py-3"
                >
                  <RotateCcw className="w-4 h-4" /> Reset
                </button>
                <button
                  id="resume-timer-btn"
                  onClick={resumeTimer}
                  className="btn-primary px-6 py-3"
                >
                  <Play className="w-5 h-5" /> Resume
                </button>
                <button
                  id="finish-paused-btn"
                  onClick={stopTimer}
                  className="btn-secondary px-5 py-3"
                >
                  <CheckCircle className="w-4 h-4" /> Finish
                </button>
              </>
            )}

            {timerState === 'done' && (
              <button
                id="log-again-btn"
                onClick={() => setShowLogModal(true)}
                className="btn-primary px-8 py-3"
              >
                <CheckCircle className="w-5 h-5" /> Log Workout
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Exercises */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-3">Exercises</h2>
        <div className="space-y-2.5">
          {workout.exercises?.map((ex: any, i: number) => (
            <div 
              key={i} 
              onClick={() => { setSelectedExercise(ex); setActiveTab('instructions'); }}
              className="card flex items-center gap-4 py-4 hover:border-indigo-300 transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center font-bold text-white text-sm shrink-0 shadow-sm">
                {i + 1}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">{ex.name}</p>
                <p className="text-sm text-slate-500">
                  {ex.sets} sets × {ex.reps} · Rest: {ex.restSeconds}s
                </p>
                {ex.notes && <p className="text-xs text-slate-400 mt-0.5">{ex.notes}</p>}
              </div>
              <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-500 transition-colors" />
            </div>
          ))}
        </div>
      </div>

      {/* Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center mx-auto mb-3 shadow-lg">
                <Trophy className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-800">Great workout! 🎉</h3>
              <p className="text-slate-500 text-sm mt-1">Here's your session summary</p>
            </div>

            {/* Summary stats */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-indigo-50 rounded-xl p-3 text-center border border-indigo-100">
                <p className="text-2xl font-black text-indigo-600">{formatTime(elapsed)}</p>
                <p className="text-xs text-slate-500 mt-0.5">Duration</p>
              </div>
              <div className="bg-orange-50 rounded-xl p-3 text-center border border-orange-100">
                <p className="text-2xl font-black text-orange-500">{estimatedCalories}</p>
                <p className="text-xs text-slate-500 mt-0.5">Calories burned</p>
              </div>
            </div>

            <div className="mb-5">
              <label className="label">How did it go? (optional)</label>
              <textarea
                id="log-notes"
                className="input resize-none"
                rows={3}
                placeholder="Felt strong today, hit a new PR..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowLogModal(false)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                id="confirm-log-btn"
                onClick={handleLog}
                disabled={logging}
                className="btn-primary flex-1"
              >
                {logging
                  ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><CheckCircle className="w-4 h-4" /> Save Log</>
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exercise Detail Modal */}
      {selectedExercise && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center sm:p-6 pb-0">
          <div className="bg-white border border-zinc-200 rounded-t-3xl sm:rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Header / Tabs */}
            <div className="flex border-b border-slate-100">
              <button 
                className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider ${activeTab === 'instructions' ? 'text-blue-700 border-b-2 border-blue-700' : 'text-slate-400 hover:text-slate-600'}`}
                onClick={() => setActiveTab('instructions')}
              >
                Instructions
              </button>
              <button 
                className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider ${activeTab === 'records' ? 'text-blue-700 border-b-2 border-blue-700' : 'text-slate-400 hover:text-slate-600'}`}
                onClick={() => setActiveTab('records')}
              >
                Records
              </button>
            </div>

            <div className="overflow-y-auto p-6 pt-4 flex-1">
              {activeTab === 'instructions' ? (
                <>
                  {/* Anatomy Image Placeholder */}
                  <div className="mb-6 rounded-2xl border border-slate-100 overflow-hidden bg-white relative aspect-[4/3] flex items-center justify-center group shadow-sm">
                    <img 
                      src={`/images/anatomy/anatomy_${(() => {
                        if (!selectedExercise || !selectedExercise.name) return 'chest';
                        const name = selectedExercise.name.toLowerCase();
                        
                        // Check shoulders first (more specific than chest/arms)
                        if (name.includes('shoulder') || name.includes('overhead') || name.includes('military') || name.includes('raise') || name.includes('arnold') || name.includes('upright') || name.includes('delt')) return 'shoulders';
                        
                        // Check triceps
                        if (name.includes('tricep') || name.includes('extension') || name.includes('dip') || name.includes('skull') || name.includes('kickback')) return 'triceps';
                        
                        // Check arms (biceps)
                        if (name.includes('curl') || name.includes('bicep')) return 'arms';
                        
                        // Check legs and cardio
                        if (name.includes('squat') || name.includes('lunge') || name.includes('leg') || name.includes('calf') || name.includes('step') || name.includes('hip') || name.includes('glute') || name.includes('bike') || name.includes('treadmill') || name.includes('run')) return 'legs';
                        
                        // Check back
                        if (name.includes('row') || name.includes('pull') || name.includes('lat') || name.includes('deadlift') || name.includes('shrug') || name.includes('chin') || name.includes('back')) return 'back';
                        
                        // Check chest
                        if (name.includes('press') || name.includes('fly') || name.includes('push') || name.includes('pec') || name.includes('chest')) return 'chest';
                        
                        // Check core
                        if (name.includes('plank') || name.includes('crunch') || name.includes('twist') || name.includes('ab') || name.includes('bug') || name.includes('core')) return 'core';
                        
                        // Check cardio / full body (burpees, jacks, climbers)
                        if (name.includes('burpee') || name.includes('jack') || name.includes('climber') || name.includes('jump')) return 'fullbody';
                        
                        // If core or cardio, we don't have an image, fallback to workout main muscle or chest
                        const wMuscle = workout.muscleGroup || '';
                        if (wMuscle.includes('back')) return 'back';
                        if (wMuscle.includes('leg')) return 'legs';
                        if (wMuscle.includes('arm')) return 'arms';
                        if (wMuscle.includes('shoulder')) return 'shoulders';
                        if (wMuscle.includes('chest')) return 'chest';
                        if (wMuscle.includes('core')) return 'core';
                        
                        return 'fullbody'; // Ultimate default
                      })()}.png`} 
                      alt="Muscle Anatomy" 
                      className="w-full h-full object-contain p-4"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }}
                    />
                    {/* Try to use a generic fallback if error */}
                    <div className="absolute inset-0 flex items-center justify-center bg-[#fafafa] -z-10">
                      <Dumbbell className="w-16 h-16 text-slate-200" />
                    </div>
                    
                    <button 
                      onClick={() => toast.success('Video demonstration coming soon!')}
                      className="absolute bottom-4 right-4 w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center text-blue-600 border border-slate-100 hover:scale-105 transition-transform"
                    >
                      <Play className="w-5 h-5 ml-1" />
                    </button>
                  </div>

                  <h3 className="text-2xl font-bold text-slate-800 mb-4 pr-8 relative">
                    {selectedExercise.name}
                    <button className="absolute right-0 top-1 text-slate-400 hover:text-slate-600">
                      <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center">
                        <span className="sr-only">Edit</span>
                        <div className="w-3 h-3 border-t-2 border-r-2 border-current transform rotate-45" />
                      </div>
                    </button>
                  </h3>

                  <div className="space-y-2 mb-8">
                    <div className="flex text-sm">
                      <span className="font-bold tracking-wider uppercase text-slate-800 w-32">Focus Area</span>
                      <span className="text-slate-600 capitalize">{workout.muscleGroup?.replace('_', ' ')}</span>
                    </div>
                    <div className="flex text-sm">
                      <span className="font-bold tracking-wider uppercase text-slate-800 w-32">Equipment</span>
                      <span className="text-slate-600">Dumbbell / Barbell</span>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h4 className="font-bold tracking-wider uppercase text-slate-800 mb-2">Preparation</h4>
                      <p className="text-slate-600 text-sm leading-relaxed">
                        Stand with feet shoulder width apart. Hold the equipment with a firm grip. Ensure your core is engaged and your back is straight before beginning the movement.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-bold tracking-wider uppercase text-slate-800 mb-2">Execution</h4>
                      <p className="text-slate-600 text-sm leading-relaxed">
                        Execute the movement in a controlled manner. Focus on the mind-muscle connection. Exhale on the exertion phase and inhale on the negative phase. Perform for {selectedExercise.reps} repetitions.
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center">
                  <RotateCcw className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No previous records found.</p>
                  <p className="text-sm text-slate-400 mt-1">Complete this exercise to log your first record!</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-[#fafafa]">
              <button 
                onClick={() => setSelectedExercise(null)}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg shadow-lg shadow-blue-200 transition-all active:scale-[0.98]"
              >
                DONE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
