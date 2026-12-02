'use client';

import { useEffect, useState, useMemo } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Plus, Dumbbell, Trash2, Search, Swords, CheckCircle,
  PlusCircle, MinusCircle, Flame, Clock, ChevronRight, Check,
  Pencil, X, Play, Sparkles, Layers
} from 'lucide-react';

interface DbExercise {
  id?: string;
  _id?: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  movementType: string;
}

interface CustomSelectedItem {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  sets: number;
  reps: string;
}

const muscleFilterOptions = ['All', 'Chest', 'Back', 'Legs', 'Arms', 'Shoulders', 'Core', 'Cardio'];

export default function CustomWorkoutsPage() {
  // Saved Custom Routines from Database
  const [myRoutines, setMyRoutines] = useState<any[]>([]);
  const [loadingRoutines, setLoadingRoutines] = useState(true);

  // Builder Modal State (Only open when user clicks "Create New Module" or "Edit")
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);

  // Master Exercise Database for Picker
  const [dbExercises, setDbExercises] = useState<DbExercise[]>([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('All');

  // Active Selected Workouts inside Builder
  const [selectedExercises, setSelectedExercises] = useState<CustomSelectedItem[]>([]);
  const [routineName, setRoutineName] = useState('My Custom Routine');
  const [saving, setSaving] = useState(false);

  // Fetch user's custom routines from MongoDB
  const fetchMyRoutines = () => {
    setLoadingRoutines(true);
    api.get('/api/workouts/my')
      .then(({ data }) => setMyRoutines(data.workouts || []))
      .catch(() => {})
      .finally(() => setLoadingRoutines(false));
  };

  // Fetch master exercise library
  useEffect(() => {
    fetchMyRoutines();

    api.get('/api/exercises')
      .then(({ data }) => {
        if (data.success && data.exercises) {
          setDbExercises(data.exercises);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingDb(false));
  }, []);

  // Filtered Master Exercises for Picker
  const filteredDbExercises = useMemo(() => {
    return dbExercises.filter((ex) => {
      const matchMuscle = selectedMuscle === 'All' || ex.muscleGroup.toLowerCase().includes(selectedMuscle.toLowerCase());
      const matchSearch = !search.trim() || ex.name.toLowerCase().includes(search.toLowerCase()) || ex.muscleGroup.toLowerCase().includes(search.toLowerCase());
      return matchMuscle && matchSearch;
    });
  }, [dbExercises, selectedMuscle, search]);

  const handleOpenCreateModal = () => {
    setEditingRoutineId(null);
    setRoutineName('My Custom Routine');
    setSelectedExercises([]);
    setIsBuilderOpen(true);
  };

  const handleOpenEditModal = (routine: any) => {
    setEditingRoutineId(routine.id || routine._id);
    setRoutineName(routine.name);
    setSelectedExercises(
      routine.exercises?.map((e: any, i: number) => ({
        exerciseId: e.exerciseId || e.id || `ex-${i}-${Date.now()}`,
        name: e.name,
        muscleGroup: e.muscleGroup || routine.muscleGroup || 'Full Body',
        equipment: e.equipment || 'Custom',
        sets: e.sets || 3,
        reps: e.reps ? String(e.reps) : '10-12',
      })) || []
    );
    setIsBuilderOpen(true);
  };

  // Add exercise to builder
  const handleAddExercise = (ex: DbExercise) => {
    const exId = ex.id || ex._id || ex.name;
    const exists = selectedExercises.some((item) => item.exerciseId === exId);
    if (exists) {
      toast.error(`${ex.name} is already added!`);
      return;
    }

    setSelectedExercises((prev) => [
      ...prev,
      {
        exerciseId: exId,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
        sets: 3,
        reps: '10-12',
      },
    ]);
    toast.success(`Added ${ex.name}! 💪`);
  };

  // Remove exercise from builder
  const handleRemoveSelected = (exerciseId: string) => {
    setSelectedExercises((prev) => prev.filter((item) => item.exerciseId !== exerciseId));
  };

  // Update sets count
  const handleUpdateSets = (exerciseId: string, delta: number) => {
    setSelectedExercises((prev) =>
      prev.map((item) => {
        if (item.exerciseId === exerciseId) {
          const newSets = Math.max(1, item.sets + delta);
          return { ...item, sets: newSets };
        }
        return item;
      })
    );
  };

  // Update reps text
  const handleUpdateReps = (exerciseId: string, reps: string) => {
    setSelectedExercises((prev) =>
      prev.map((item) => (item.exerciseId === exerciseId ? { ...item, reps } : item))
    );
  };

  // Save Custom Workout Routine to MongoDB
  const handleSaveRoutine = async () => {
    if (selectedExercises.length === 0) {
      toast.error('Please add at least 1 exercise before saving.');
      return;
    }

    setSaving(true);
    try {
      const rawMg = (selectedExercises[0]?.muscleGroup || '').toLowerCase();
      let safeMg = 'full_body';
      if (rawMg.includes('chest')) safeMg = 'chest';
      else if (rawMg.includes('back') || rawMg.includes('lat') || rawMg.includes('rhomboid')) safeMg = 'back';
      else if (rawMg.includes('leg') || rawMg.includes('quad') || rawMg.includes('glute') || rawMg.includes('calf')) safeMg = 'legs';
      else if (rawMg.includes('arm') || rawMg.includes('bicep') || rawMg.includes('tricep')) safeMg = 'arms';
      else if (rawMg.includes('shoulder') || rawMg.includes('delt')) safeMg = 'shoulders';
      else if (rawMg.includes('core') || rawMg.includes('ab') || rawMg.includes('oblique')) safeMg = 'core';
      else if (rawMg.includes('cardio')) safeMg = 'cardio';

      const payload = {
        name: routineName.trim() || 'My Custom Routine',
        muscleGroup: safeMg,
        difficulty: 'intermediate',
        durationMinutes: selectedExercises.length * 10,
        caloriesBurned: selectedExercises.length * 75,
        exercises: selectedExercises.map((item) => ({
          exerciseId: item.exerciseId,
          name: item.name,
          muscleGroup: item.muscleGroup,
          equipment: item.equipment,
          sets: item.sets,
          reps: item.reps || '10-12',
          restSeconds: 60,
        })),
      };

      if (editingRoutineId) {
        await api.put(`/api/workouts/${editingRoutineId}`, payload);
        toast.success(`🎉 Updated "${payload.name}"!`);
      } else {
        await api.post('/api/workouts', payload);
        toast.success(`🎉 Created custom routine "${payload.name}"!`);
      }

      setIsBuilderOpen(false);
      fetchMyRoutines();
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || 'Failed to save routine.';
      toast.error(`Save failed: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  // Log session directly
  const handleLogRoutine = async (r: any) => {
    try {
      await api.post('/api/logs/workout', {
        workoutId: r.id || r._id,
        workoutName: r.name,
        muscleGroup: r.muscleGroup || 'Full Body',
        durationMinutes: r.durationMinutes || 45,
        caloriesBurned: r.caloriesBurned || 350,
        notes: `Completed custom routine: ${r.name}`,
      });
      toast.success(`Logged ${r.name} session! 🔥`);
    } catch {
      toast.error('Failed to log workout session.');
    }
  };

  // Delete saved routine from MongoDB
  const handleDeleteRoutine = async (id: string) => {
    if (!confirm('Delete this custom routine?')) return;
    try {
      await api.delete(`/api/workouts/${id}`);
      toast.success('Routine deleted.');
      fetchMyRoutines();
    } catch {
      toast.error('Failed to delete routine.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* ── TOP BANNER ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase flex items-center gap-2">
            <Swords className="w-8 h-8 text-indigo-600" /> Custom Workout Modules
          </h1>
          <p className="text-xs text-indigo-700 font-semibold mt-0.5">
            Your saved custom workouts. Click "+ Create New Custom Module" to pick exercises & set custom sets/reps.
          </p>
        </div>

        <button
          id="open-create-module-btn"
          onClick={handleOpenCreateModal}
          className="btn-primary py-3 px-5 text-xs uppercase tracking-wider font-extrabold flex items-center gap-2 shadow-md shadow-indigo-500/20"
        >
          <Plus className="w-4 h-4" /> Create New Custom Module
        </button>
      </div>

      {/* ── INITIAL DISPLAY: SAVED CUSTOM MODULES LIST ── */}
      {loadingRoutines ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-44 rounded-3xl" />)}
        </div>
      ) : myRoutines.length === 0 ? (
        /* Empty State */
        <div className="card text-center py-16 bg-white border-zinc-200 rounded-3xl p-8 space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto shadow-inner">
            <Layers className="w-8 h-8 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">No Custom Modules Created Yet</h3>
            <p className="text-slate-500 text-xs max-w-md mx-auto leading-relaxed">
              Design your own personalized routines! Select exercises from our database, set custom Sets & Reps for each, and save your module.
            </p>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="btn-primary py-3.5 px-6 text-xs font-extrabold uppercase tracking-wider shadow-md shadow-indigo-500/20 inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Create New Custom Module
          </button>
        </div>
      ) : (
        /* Saved Custom Modules Grid */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 uppercase tracking-wider">
              Saved Custom Modules ({myRoutines.length})
            </h2>
            <span className="text-xs text-indigo-700 font-bold bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
              Saved to Your Account
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myRoutines.map((r, i) => (
              <div
                key={r.id || r._id || i}
                className="bg-white border border-zinc-200/90 hover:border-indigo-500/40 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 hover:shadow-lg group shadow-xs"
              >
                <div className="space-y-4">
                  {/* Title & Actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 capitalize">
                        {r.muscleGroup?.replace(/_/g, ' ')}
                      </span>
                      <h3 className="font-extrabold text-xl text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug mt-1">
                        {r.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleOpenEditModal(r)}
                        className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 hover:text-slate-900 transition-colors"
                        title="Edit Module"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteRoutine(r.id || r._id)}
                        className="p-2 hover:bg-rose-50 rounded-xl text-rose-600 hover:text-rose-700 transition-colors"
                        title="Delete Module"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Exercises breakdown */}
                  <div className="bg-[#fafafa] p-3.5 rounded-2xl border border-zinc-200/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <span>Exercises ({r.exercises?.length || 0}):</span>
                      <span>Sets × Reps</span>
                    </div>

                    <div className="space-y-1.5">
                      {r.exercises?.map((ex: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between text-slate-700">
                          <span className="font-semibold text-slate-800 truncate">{ex.name}</span>
                          <span className="text-indigo-700 font-bold text-[11px] shrink-0 ml-2">{ex.sets} Sets × {ex.reps}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer CTA */}
                <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" /> {r.durationMinutes} min
                    </span>
                    <span className="flex items-center gap-1 font-medium">
                      <Flame className="w-3.5 h-3.5 text-orange-500" /> {r.caloriesBurned} kcal
                    </span>
                  </div>

                  <button
                    onClick={() => handleLogRoutine(r)}
                    className="btn-primary py-2.5 px-4 text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-indigo-500/20"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Log Session
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── CREATE / EDIT WORKOUT BUILDER MODAL SHEET (Opens only on click) ── */}
      {isBuilderOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 w-full max-w-5xl shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 my-6 max-h-[92vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {editingRoutineId ? 'Edit Custom Module' : 'Create New Custom Module'}
                </h3>
                <p className="text-xs text-indigo-700 font-semibold mt-0.5">
                  Pick exercises from the database, adjust Sets & Reps, and save to your account
                </p>
              </div>
              <button
                onClick={() => setIsBuilderOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 border border-zinc-200 flex items-center justify-center text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2-Column Builder */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-1">
              
              {/* LEFT COLUMN (5 COLS): SELECTED EXERCISES & SETS/REPS CONFIG */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-[#fafafa] border border-zinc-200 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-200/80 pb-2.5">
                    <h4 className="font-extrabold text-slate-900 text-sm">Selected Exercises ({selectedExercises.length})</h4>
                    {selectedExercises.length > 0 && (
                      <button
                        onClick={() => setSelectedExercises([])}
                        className="text-[11px] text-rose-600 hover:text-rose-700 font-semibold"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  {/* Routine Name */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 mb-1 block uppercase">Module Name *</label>
                    <input
                      type="text"
                      className="input bg-white border-zinc-200 text-slate-900 text-xs font-bold"
                      placeholder="e.g., Push Day Alpha"
                      value={routineName}
                      onChange={(e) => setRoutineName(e.target.value)}
                    />
                  </div>

                  {/* Selected List */}
                  {selectedExercises.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-slate-300 rounded-xl p-3 bg-white">
                      <Dumbbell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-700">No exercises added yet</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Click <strong className="text-indigo-700">+ Add</strong> on any exercise from the right list.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1 scrollbar-none">
                      {selectedExercises.map((item) => (
                        <div key={item.exerciseId} className="bg-white border border-zinc-200 rounded-xl p-3 space-y-2 shadow-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h5 className="font-extrabold text-slate-900 text-xs">{item.name}</h5>
                              <span className="text-[9px] text-indigo-700 font-semibold">{item.muscleGroup}</span>
                            </div>
                            <button
                              onClick={() => handleRemoveSelected(item.exerciseId)}
                              className="text-rose-600 hover:text-rose-700 p-1"
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Sets & Reps Inputs */}
                          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                            <div>
                              <span className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Sets</span>
                              <div className="flex items-center gap-1.5 bg-[#fafafa] border border-zinc-200 rounded-lg px-2 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateSets(item.exerciseId, -1)}
                                  className="text-slate-500 hover:text-slate-900"
                                >
                                  <MinusCircle className="w-3.5 h-3.5" />
                                </button>
                                <span className="font-extrabold text-slate-900 text-xs flex-1 text-center">{item.sets}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateSets(item.exerciseId, 1)}
                                  className="text-indigo-600 hover:text-indigo-700"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div>
                              <span className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Reps</span>
                              <input
                                type="text"
                                className="input bg-[#fafafa] border-zinc-200 text-slate-900 py-0.5 px-2 text-xs text-center font-bold"
                                placeholder="10-12"
                                value={item.reps}
                                onChange={(e) => handleUpdateReps(item.exerciseId, e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Save Button */}
                  <button
                    onClick={handleSaveRoutine}
                    disabled={saving || selectedExercises.length === 0}
                    className="btn-primary w-full py-3 text-xs uppercase tracking-wider font-extrabold shadow-md shadow-indigo-500/20"
                  >
                    {saving ? 'Saving...' : editingRoutineId ? 'Update Custom Module' : 'Save Custom Module'}
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN (7 COLS): EXERCISE DATABASE PICKER */}
              <div className="lg:col-span-7 space-y-3">
                <div className="bg-[#fafafa] border border-zinc-200 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <h4 className="font-extrabold text-slate-900 text-sm">Pick Exercises ({filteredDbExercises.length})</h4>

                    <div className="relative w-full sm:w-56">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search exercises..."
                        className="input pl-8 text-xs bg-white border-zinc-200 text-slate-900 w-full rounded-xl py-1.5 shadow-xs"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Category Pills */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {muscleFilterOptions.map((m) => (
                      <button
                        key={m}
                        onClick={() => setSelectedMuscle(m)}
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                          selectedMuscle === m
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 hover:bg-slate-100 border border-zinc-200'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {/* Exercises Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[50vh] overflow-y-auto pr-1 scrollbar-none pt-1">
                    {filteredDbExercises.map((ex, i) => {
                      const exId = ex.id || ex._id || ex.name;
                      const isAdded = selectedExercises.some((item) => item.exerciseId === exId);

                      return (
                        <div
                          key={ex.id || ex._id || i}
                          className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                            isAdded
                              ? 'bg-indigo-50 border-indigo-300'
                              : 'bg-white border-zinc-200 hover:border-indigo-500/40 shadow-xs'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                              {ex.muscleGroup}
                            </span>
                            <h5 className="font-extrabold text-slate-900 text-xs mt-1 truncate">{ex.name}</h5>
                            <p className="text-[10px] text-slate-500 truncate">{ex.equipment}</p>
                          </div>

                          {isAdded ? (
                            <div className="flex items-center gap-1 text-indigo-700 text-[11px] font-bold px-2 py-1 bg-indigo-100 rounded-lg shrink-0">
                              <Check className="w-3 h-3" /> Added
                            </div>
                          ) : (
                            <button
                              onClick={() => handleAddExercise(ex)}
                              className="btn-primary py-1 px-2.5 text-[11px] font-extrabold flex items-center gap-1 shrink-0"
                            >
                              <Plus className="w-3 h-3" /> Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
