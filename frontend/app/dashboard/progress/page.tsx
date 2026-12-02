'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import {
  format, startOfWeek, addDays, isSameDay, subWeeks, addWeeks,
} from 'date-fns';
import {
  Dumbbell, Download, Ruler, Plus, X, ChevronLeft, ChevronRight,
  TrendingUp, Clock, Flame, Activity, BarChart2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import TrainingFrequencyHeatmap from '@/components/BodyMuscleHeatmap';

export default function ProgressPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [workoutLogs, setWorkoutLogs] = useState<any[]>([]);
  const [measurements, setMeasurements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Tab: 'report' | 'measurements'
  const [activeTab, setActiveTab] = useState<'report' | 'measurements'>('report');

  // Weekly strip navigation
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week

  // Measurement form
  const [showMeasureForm, setShowMeasureForm] = useState(false);
  const [savingMeasure, setSavingMeasure] = useState(false);
  const [measureForm, setMeasureForm] = useState({
    chest: '', waist: '', hips: '', biceps: '', thighs: '', calves: '', shoulders: '', neck: '', notes: '',
  });

  // Quick log modal
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [quickLogDate, setQuickLogDate] = useState<Date>(new Date());
  const [quickLogForm, setQuickLogForm] = useState({
    workoutName: '',
    muscleGroup: 'Chest',
    durationMinutes: 45,
    caloriesBurned: 300,
    notes: '',
  });
  const [submittingLog, setSubmittingLog] = useState(false);

  const fetchData = () => {
    Promise.all([
      api.get('/api/logs/analytics'),
      api.get('/api/logs/workout?limit=200'),
      api.get('/api/measurements'),
    ]).then(([aRes, lRes, mRes]) => {
      setAnalytics(aRes.data.analytics);
      setWorkoutLogs(lRes.data.logs || []);
      setMeasurements(mRes.data.measurements || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  // -- Stats ----------------------------------------------
  const totalWorkouts = workoutLogs.length;
  const totalTimeMin = workoutLogs.reduce((s, l) => s + (l.durationMinutes || 0), 0);
  const totalVolumeKg = workoutLogs.reduce((s, l) => s + ((l.durationMinutes || 0) * 15), 0);
  const displayVolume = totalVolumeKg > 1000 ? `${(totalVolumeKg / 1000).toFixed(1)}K` : `${totalVolumeKg}`;

  // -- Weekly strip ---------------------------------------
  const today = new Date();
  const baseWeekStart = startOfWeek(
    addWeeks(today, weekOffset),
    { weekStartsOn: 0 }
  );
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(baseWeekStart, i));
  const weekLabel = weekOffset === 0
    ? 'This Week'
    : weekOffset === -1
    ? 'Last Week'
    : format(baseWeekStart, 'MMM d');

  // Stats for the displayed week
  const weekLogs = workoutLogs.filter((l) =>
    weekDays.some((d) => isSameDay(new Date(l.date), d))
  );
  const todayMin = workoutLogs
    .filter((l) => isSameDay(new Date(l.date), today))
    .reduce((s, l) => s + (l.durationMinutes || 0), 0);
  const weekTotal = weekLogs.reduce((s, l) => s + (l.durationMinutes || 0), 0);
  const weekAvgMin = weekLogs.length > 0 ? Math.round(weekTotal / 7) : 0;

  // -- Weekly chart (workouts per week) ------------------
  const weeklyChartData = (analytics?.weeklyActivity || [])
    .slice(-8)
    .map((w: any) => {
      // Backend now returns weekStart as ISO date string e.g. "2026-10-21"
      const dateStr = w.weekStart || `${w._id?.year || new Date().getFullYear()}-01-01`;
      const d = new Date(dateStr + 'T00:00:00');
      return {
        label: format(d, 'MMM d').toUpperCase(),
        workouts: w.count,
      };
    });

  // -- CSV Export ----------------------------------------
  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const response = await api.get('/api/export/workouts/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `GFit_Logs_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('CSV exported! 📊');
    } catch {
      toast.error('Failed to export CSV');
    } finally {
      setIsExporting(false);
    }
  };

  // -- Quick log submit ----------------------------------
  const handleQuickLogSubmit = async () => {
    if (!quickLogForm.workoutName.trim()) {
      toast.error('Enter a workout name');
      return;
    }
    setSubmittingLog(true);
    try {
      await api.post('/api/logs/workout', {
        workoutName: quickLogForm.workoutName,
        muscleGroup: quickLogForm.muscleGroup,
        durationMinutes: Number(quickLogForm.durationMinutes),
        caloriesBurned: Number(quickLogForm.caloriesBurned),
        notes: quickLogForm.notes,
        workoutDate: quickLogDate.toISOString(),
      });
      toast.success('Workout logged! 💪');
      setShowQuickLog(false);
      setQuickLogForm({ workoutName: '', muscleGroup: 'Chest', durationMinutes: 45, caloriesBurned: 300, notes: '' });
      fetchData();
    } catch {
      toast.error('Failed to save log');
    } finally {
      setSubmittingLog(false);
    }
  };

  // -- Measurement save ----------------------------------
  const handleSaveMeasurement = async () => {
    setSavingMeasure(true);
    try {
      await api.post('/api/measurements', measureForm);
      toast.success('Measurements saved! 📏');
      setShowMeasureForm(false);
      setMeasureForm({ chest: '', waist: '', hips: '', biceps: '', thighs: '', calves: '', shoulders: '', neck: '', notes: '' });
      fetchData();
    } catch {
      toast.error('Failed to save measurements');
    } finally {
      setSavingMeasure(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4 pt-4">
        {[1, 2, 3].map((i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-24 space-y-0">

      {/* ══ Page Header ═══════════════════════════════════ */}
      <div className="flex items-center justify-between pt-2 pb-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 uppercase">Report</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Your fitness progress overview</p>
        </div>
        <button
          onClick={handleExportCsv}
          disabled={isExporting}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-white border border-zinc-200 px-3 py-2 rounded-xl hover:bg-[#fafafa] transition-all shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          {isExporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {/* ══ Tab Switcher ══════════════════════════════════ */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl mb-5 border border-zinc-200">
        {[
          { id: 'report', label: 'Report' },
          { id: 'measurements', label: 'Measurements' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════
          REPORT TAB
      ═══════════════════════════════════════════════════ */}
      {activeTab === 'report' && (
        <div className="space-y-5">

          {/* -- TOTAL SUMMARY --------------------------- */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-4 uppercase tracking-wide">Total</h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Workouts', value: totalWorkouts, icon: Dumbbell, color: 'text-blue-600' },
                { label: 'Time (min)', value: totalTimeMin.toLocaleString(), icon: Clock, color: 'text-blue-600' },
                { label: 'Volume (kg)', value: displayVolume, icon: TrendingUp, color: 'text-blue-600' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="text-center">
                  <p className="text-xs text-slate-500 font-semibold mb-1">{label}</p>
                  <p className={`text-2xl font-black ${color}`}>{value}</p>
                </div>
              ))}
            </div>

            {/* Workout times per week bar chart */}
            <div className="mt-5">
              <p className="text-xs font-bold text-slate-600 mb-3">Workout times per week</p>
              {weeklyChartData.length === 0 ? (
                <div className="h-32 flex items-center justify-center text-slate-400 text-xs bg-[#fafafa] rounded-xl border border-zinc-200">
                  No workout data yet
                </div>
              ) : (
                <div className="bg-[#fafafa] rounded-xl p-3 pt-4 border border-zinc-200 w-full min-w-0">
                  <ResponsiveContainer width="100%" height={160} minWidth={0} minHeight={0}>
                    <BarChart data={weeklyChartData} margin={{ top: 0, right: 0, left: -28, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 9, fill: '#94a3b8', fontWeight: 600 }}
                        dy={8}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fill: '#94a3b8' }}
                        tickCount={5}
                        allowDecimals={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                        contentStyle={{
                          backgroundColor: '#fff',
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          fontSize: '11px',
                          fontWeight: 700,
                        }}
                        formatter={(v) => [`${v} workouts`, '']}
                      />
                      <Bar dataKey="workouts" radius={[6, 6, 6, 6]} maxBarSize={22}>
                        {weeklyChartData.map((_: any, index: number) => (
                          <Cell
                            key={index}
                            fill={
                              index === weeklyChartData.length - 1
                                ? '#1d4ed8'
                                : '#93c5fd'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* -- THIS WEEK strip ------------------------- */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">{weekLabel}</h2>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setWeekOffset((w) => w - 1)}
                  className="p-1.5 rounded-lg border border-zinc-200 text-slate-500 hover:bg-[#fafafa] transition-all"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setWeekOffset((w) => Math.min(w + 1, 0))}
                  disabled={weekOffset === 0}
                  className="p-1.5 rounded-lg border border-zinc-200 text-slate-500 hover:bg-[#fafafa] transition-all disabled:opacity-30"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Day strip */}
            <div className="grid grid-cols-7 gap-1 mb-5">
              {(['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const).map((d, i) => {
                const day = weekDays[i];
                const isToday = isSameDay(day, today);
                const hasLog = workoutLogs.some((l) => isSameDay(new Date(l.date), day));
                return (
                  <div
                    key={i}
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                    onClick={() => {
                      setQuickLogDate(day);
                      setShowQuickLog(true);
                    }}
                  >
                    <span className="text-[10px] font-bold text-slate-400 uppercase">{d}</span>
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-extrabold transition-all relative ${
                        isToday
                          ? 'bg-slate-900 text-white'
                          : hasLog
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {format(day, 'd')}
                      {hasLog && !isToday && (
                        <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-blue-500" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Week stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#fafafa] rounded-xl p-3.5 border border-zinc-200">
                <p className="text-xs text-slate-500 font-semibold mb-1">Today (min)</p>
                <p className="text-2xl font-black text-blue-600">{todayMin}</p>
              </div>
              <div className="bg-[#fafafa] rounded-xl p-3.5 border border-zinc-200">
                <p className="text-xs text-slate-500 font-semibold mb-1">Weekly avg (min)</p>
                <p className="text-2xl font-black text-blue-600">{weekAvgMin}</p>
              </div>
            </div>
          </div>

          {/* -- TRAINING FREQUENCY HEATMAP -------------- */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
            <TrainingFrequencyHeatmap workoutLogs={workoutLogs} />
          </div>

          {/* -- HISTORY TABLE --------------------------- */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">History</h3>
              <button
                onClick={() => {
                  setQuickLogDate(new Date());
                  setShowQuickLog(true);
                }}
                className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl hover:bg-indigo-100 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Log Workout
              </button>
            </div>

            {workoutLogs.length === 0 ? (
              <div className="text-center py-10">
                <Dumbbell className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-500">No workouts logged yet</p>
                <p className="text-xs text-slate-400 mt-1">Tap "Log Workout" to get started</p>
              </div>
            ) : (
              <div className="space-y-2">
                {workoutLogs.slice(0, 20).map((log, idx) => {
                  const dayLogs = workoutLogs.filter((l) =>
                    isSameDay(new Date(l.date), new Date(log.date))
                  );
                  const isFirst = workoutLogs.slice(0, idx).every(
                    (l) => !isSameDay(new Date(l.date), new Date(log.date))
                  );
                  return (
                    <div key={log.id || idx}>
                      {isFirst && (
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest pt-2 pb-1">
                          {format(new Date(log.date), 'EEEE, MMM d yyyy')}
                        </p>
                      )}
                      <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-[#fafafa] border border-slate-100 hover:border-zinc-200 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                            <Dumbbell className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 leading-none">
                              {log.workoutName || 'Workout'}
                            </p>
                            <span className="text-[10px] font-bold capitalize text-slate-500 mt-0.5 inline-block">
                              {log.muscleGroup?.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-blue-600">{log.durationMinutes} min</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {workoutLogs.length > 20 && (
                  <p className="text-center text-xs text-slate-400 pt-2">
                    Showing 20 of {workoutLogs.length} workouts
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          MEASUREMENTS TAB
      ═══════════════════════════════════════════════════ */}
      {activeTab === 'measurements' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Body Measurements ({measurements.length})
            </p>
            <button
              onClick={() => setShowMeasureForm(true)}
              className="flex items-center gap-1.5 btn-primary py-2 px-3 text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" /> Log Measurements
            </button>
          </div>

          {measurements.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center shadow-xs">
              <Ruler className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-600">No measurements logged yet</p>
              <p className="text-xs text-slate-400 mt-1">Track chest, waist, arms & more</p>
              <button
                onClick={() => setShowMeasureForm(true)}
                className="btn-primary mt-4 px-5 py-2 text-xs font-bold"
              >
                Log First Measurement
              </button>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#fafafa] border-b border-zinc-200 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                      {['Date', 'Chest', 'Waist', 'Hips', 'Biceps', 'Thighs', 'Calves', 'Shoulders'].map((h) => (
                        <th key={h} className="text-left py-3 px-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {measurements.map((m, idx) => (
                      <tr key={m.id || idx} className="hover:bg-[#fafafa] transition-colors">
                        <td className="py-3 px-3 text-xs font-bold text-slate-700">
                          {format(new Date(m.date), 'MMM d, yyyy')}
                        </td>
                        {['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves', 'shoulders'].map((f) => (
                          <td key={f} className="py-3 px-3 text-xs font-semibold text-blue-600">
                            {m[f] ? `${m[f]} cm` : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          QUICK WORKOUT LOG MODAL
      ═══════════════════════════════════════════════════ */}
      {showQuickLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-zinc-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-slate-900">Log Workout</h3>
                <p className="text-[11px] text-blue-600 font-semibold mt-0.5">
                  {format(quickLogDate, 'EEEE, MMM d yyyy')}
                </p>
              </div>
              <button onClick={() => setShowQuickLog(false)} className="text-slate-400 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1.5">
                  Workout Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Push Day — Chest & Shoulders"
                  value={quickLogForm.workoutName}
                  onChange={(e) => setQuickLogForm((p) => ({ ...p, workoutName: e.target.value }))}
                  className="input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Target Muscle
                  </label>
                  <select
                    value={quickLogForm.muscleGroup}
                    onChange={(e) => setQuickLogForm((p) => ({ ...p, muscleGroup: e.target.value }))}
                    className="input"
                  >
                    {['Chest', 'Back', 'Shoulders', 'Arms', 'Core', 'Legs', 'Full Body'].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    value={quickLogForm.durationMinutes}
                    onChange={(e) => setQuickLogForm((p) => ({ ...p, durationMinutes: Number(e.target.value) }))}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1.5">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  placeholder="Exercises, sets, PR notes…"
                  value={quickLogForm.notes}
                  onChange={(e) => setQuickLogForm((p) => ({ ...p, notes: e.target.value }))}
                  className="input"
                />
              </div>
            </div>
            <div className="p-5 pt-0 flex gap-2">
              <button onClick={() => setShowQuickLog(false)} className="btn-secondary flex-1 py-2.5 text-xs font-bold">
                Cancel
              </button>
              <button
                onClick={handleQuickLogSubmit}
                disabled={submittingLog}
                className="btn-primary flex-1 py-2.5 text-xs font-bold"
              >
                {submittingLog ? 'Saving…' : 'Save Log'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          MEASUREMENT FORM MODAL
      ═══════════════════════════════════════════════════ */}
      {showMeasureForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-zinc-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Log Body Measurements</h3>
              <button onClick={() => setShowMeasureForm(false)} className="text-slate-400 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-3">
              {[
                ['Chest (cm)', 'chest'],
                ['Waist (cm)', 'waist'],
                ['Hips (cm)', 'hips'],
                ['Biceps (cm)', 'biceps'],
                ['Thighs (cm)', 'thighs'],
                ['Calves (cm)', 'calves'],
                ['Shoulders (cm)', 'shoulders'],
                ['Neck (cm)', 'neck'],
              ].map(([label, field]) => (
                <div key={field}>
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1.5 block">
                    {label}
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={(measureForm as any)[field]}
                    onChange={(e) => setMeasureForm((p) => ({ ...p, [field]: e.target.value }))}
                    className="w-full py-2 px-3 rounded-xl bg-[#fafafa] border border-zinc-200 text-slate-900 text-sm outline-none focus:border-blue-400"
                  />
                </div>
              ))}
              <div className="col-span-2">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1.5 block">
                  Notes
                </label>
                <input
                  type="text"
                  placeholder="Optional notes…"
                  value={measureForm.notes}
                  onChange={(e) => setMeasureForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full py-2 px-3 rounded-xl bg-[#fafafa] border border-zinc-200 text-slate-900 text-sm outline-none focus:border-blue-400"
                />
              </div>
            </div>
            <div className="p-5 border-t border-slate-100">
              <button
                onClick={handleSaveMeasurement}
                disabled={savingMeasure}
                className="btn-primary w-full py-3 text-xs uppercase tracking-wider font-bold"
              >
                {savingMeasure ? 'Saving…' : 'Save Measurements'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
