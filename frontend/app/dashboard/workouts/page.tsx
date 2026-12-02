'use client';

import { useEffect, useState, useMemo } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Search, SlidersHorizontal, ChevronRight, X, Check, Dumbbell, Clock, Flame, CheckCircle, PlusCircle,
  Target, Sparkles, ShieldAlert, Zap, BookOpen, Layers, Wind, CheckCircle2, Award
} from 'lucide-react';

interface DbExercise {
  id?: string;
  _id?: string;
  name: string;
  category?: string;
  muscleGroup: string;
  secondaryMuscle?: string;
  equipment: string;
  movementType?: string;
  difficulty?: string;
  instructions?: string;
}

const focusAreaOptions = ['All', 'Chest', 'Back', 'Lats', 'Delts', 'Biceps', 'Triceps', 'Quadriceps', 'Glutes', 'Hamstrings', 'Abs', 'Obliques', 'Forearms', 'Calves', 'Cardio'];
const equipmentOptions = ['All', 'Barbell', 'Dumbbell', 'Cable', 'Kettlebell', 'Landmine', 'Machine', 'Smith Machine', 'TRX Straps', 'Gymnastic Rings', 'Pull-up Bar', 'Bodyweight', 'Resistance Band', 'Sled', 'Battle Ropes', 'Medicine Ball', 'Stability Ball', 'Plyo Box'];
const difficultyOptions = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function WorkoutsPage() {
  const [exercisesList, setExercisesList] = useState<DbExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  // Active Filter state
  const [tempFocusArea, setTempFocusArea] = useState('All');
  const [tempEquipment, setTempEquipment] = useState('All');
  const [tempMovementType, setTempMovementType] = useState('All');
  const [tempDifficulty, setTempDifficulty] = useState('All');

  const [activeFocusArea, setActiveFocusArea] = useState('All');
  const [activeEquipment, setActiveEquipment] = useState('All');
  const [activeMovementType, setActiveMovementType] = useState('All');
  const [activeDifficulty, setActiveDifficulty] = useState('All');

  // Selected exercise detail modal
  const [selectedExercise, setSelectedExercise] = useState<DbExercise | null>(null);

  const [isLogging, setIsLogging] = useState(false);
  const [logDuration, setLogDuration] = useState(45);
  const [logNotes, setLogNotes] = useState('');
  const [submittingLog, setSubmittingLog] = useState(false);

  // FETCH EXERCISES DIRECTLY FROM MONGODB /api/exercises
  const fetchExercisesFromDb = () => {
    setLoading(true);
    api.get('/api/exercises')
      .then(({ data }) => {
        if (data.success && data.exercises) {
          setExercisesList(data.exercises);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchExercisesFromDb();
  }, []);

  // Map muscle group name to image category for visual thumbnail
  const getImageCategory = (muscleGroup: string) => {
    const mg = muscleGroup.toLowerCase();
    if (mg.includes('chest') || mg.includes('pectoral')) return 'chest';
    if (mg.includes('back') || mg.includes('lats') || mg.includes('rhomboid') || mg.includes('trap')) return 'back';
    if (mg.includes('bicep') || mg.includes('brachia') || mg.includes('forearm')) return 'arms';
    if (mg.includes('tricep')) return 'triceps';
    if (mg.includes('delt') || mg.includes('shoulder')) return 'shoulders';
    if (mg.includes('quad') || mg.includes('leg') || mg.includes('glute') || mg.includes('hamstring') || mg.includes('calf') || mg.includes('adductor')) return 'legs';
    if (mg.includes('abs') || mg.includes('core') || mg.includes('oblique') || mg.includes('abdominis')) return 'core';
    return 'fullbody';
  };

  // Helper to extract secondary muscle activation
  const getSecondaryMuscles = (mg: string, name: string) => {
    const lower = mg.toLowerCase();
    const nameLower = name.toLowerCase();
    if (lower.includes('chest')) return 'Triceps Brachii, Anterior Deltoids, Serratus Anterior';
    if (lower.includes('back') || lower.includes('lat') || lower.includes('trap')) return 'Biceps Brachii, Rhomboids, Rear Deltoids, Forearms';
    if (lower.includes('delt') || lower.includes('shoulder')) return 'Triceps, Upper Chest, Traps, Core Stabilizers';
    if (lower.includes('bicep')) return 'Brachialis, Brachioradialis, Forearm Flexors';
    if (lower.includes('tricep')) return 'Anterior Deltoids, Upper Pectorals, Core';
    if (lower.includes('quad') || nameLower.includes('squat')) return 'Gluteus Maximus, Hamstrings, Adductors, Core';
    if (lower.includes('hamstring') || lower.includes('glute') || nameLower.includes('deadlift') || nameLower.includes('rdl')) return 'Glutes, Lower Back (Erector Spinae), Forearms, Traps';
    if (lower.includes('abs') || lower.includes('oblique') || lower.includes('core')) return 'Hip Flexors, Obliques, Lower Back';
    if (lower.includes('calf')) return 'Soleus, Gastrocnemius, Tibialis Anterior';
    if (lower.includes('cardio')) return 'Cardiovascular System, Quadriceps, Core';
    return 'Core Stabilizers, Joint Ligaments';
  };

  // Helper to get structured 3-step execution guide
  const getExecutionSteps = (ex: DbExercise) => {
    if (ex.instructions && ex.instructions.length > 15) {
      const parts = ex.instructions.split('.').map(s => s.trim()).filter(s => s.length > 0);
      if (parts.length >= 3) {
        return [
          { step: 1, title: 'Setup & Stance', desc: parts[0] + '.' },
          { step: 2, title: 'Execution', desc: parts[1] + '.' },
          { step: 3, title: 'Peak Squeeze', desc: parts.slice(2).join('. ') + '.' },
        ];
      }
      return [
        { step: 1, title: 'Setup & Grip', desc: `Position yourself securely with proper equipment alignment for ${ex.name}.` },
        { step: 2, title: 'Execution Phase', desc: ex.instructions },
        { step: 3, title: 'Peak Contraction', desc: `Hold the peak tension for 1 second before slowly returning to starting position.` },
      ];
    }
    return [
      { step: 1, title: 'Setup & Grip', desc: `Position your body with feet shoulder-width apart, brace your core, and grip the ${ex.equipment} securely.` },
      { step: 2, title: 'Controlled Movement', desc: `Initiate the movement focusing on target muscle ${ex.muscleGroup}. Lower under control and press/pull with maximum focus.` },
      { step: 3, title: 'Peak Squeeze & Reset', desc: `Pause for 1-2 seconds at maximum contraction, then return smoothly under full control.` },
    ];
  };

  // Helper to get pro trainer tips & safety cues
  const getProTips = (ex: DbExercise) => {
    const mg = ex.muscleGroup.toLowerCase();
    const tips = [
      { icon: Wind, title: 'Breathing Cue', desc: 'Inhale during lowering phase; exhale forcefully at peak exertion.' },
      { icon: ShieldAlert, title: 'Form & Safety', desc: 'Maintain neutral spine & braced core. Avoid swinging or momentum.' },
      { icon: Zap, title: 'Tempo Control', desc: 'Follow 2-1-1 tempo: 2s controlled lowering, 1s peak squeeze, 1s lift.' },
    ];
    if (mg.includes('chest') || mg.includes('delt')) {
      tips[1] = { icon: ShieldAlert, title: 'Shoulder Protection', desc: 'Keep shoulder blades retracted and depressed to protect rotator cuff joints.' };
    } else if (mg.includes('back') || mg.includes('lat')) {
      tips[1] = { icon: ShieldAlert, title: 'Elbow Drive Cue', desc: 'Drive through your elbows rather than pulling with your forearms.' };
    } else if (mg.includes('quad') || mg.includes('hamstring') || mg.includes('glute')) {
      tips[1] = { icon: ShieldAlert, title: 'Knee Alignment', desc: 'Ensure knees track in line with toes and do not cave inward under load.' };
    }
    return tips;
  };

  // Helper to get key benefits
  const getBenefits = (ex: DbExercise) => {
    return [
      `Builds target muscle hypertrophy & strength in ${ex.muscleGroup}.`,
      `Enhances joint stability, tendon endurance & posture alignment.`,
      `Maximizes athletic power transfer for compound movement capability.`
    ];
  };

  // Filtered List
  const filteredExercises = useMemo(() => {
    return exercisesList.filter((ex) => {
      let matchFocus = true;
      if (activeFocusArea !== 'All') {
        matchFocus = ex.muscleGroup.toLowerCase().includes(activeFocusArea.toLowerCase());
      }
      let matchEquip = true;
      if (activeEquipment !== 'All') {
        matchEquip = ex.equipment.toLowerCase().includes(activeEquipment.toLowerCase());
      }
      let matchMovement = true;
      if (activeMovementType !== 'All') {
        matchMovement = ex.movementType === activeMovementType;
      }
      let matchDiff = true;
      if (activeDifficulty !== 'All') {
        matchDiff = (ex.difficulty || '').toLowerCase() === activeDifficulty.toLowerCase();
      }
      let matchQuery = true;
      if (search.trim()) {
        const q = search.toLowerCase();
        matchQuery = ex.name.toLowerCase().includes(q) ||
          ex.muscleGroup.toLowerCase().includes(q) ||
          (ex.secondaryMuscle || '').toLowerCase().includes(q) ||
          ex.equipment.toLowerCase().includes(q);
      }
      return matchFocus && matchEquip && matchMovement && matchDiff && matchQuery;
    });
  }, [exercisesList, activeFocusArea, activeEquipment, activeMovementType, activeDifficulty, search]);

  const handleApplyFilter = () => {
    setActiveFocusArea(tempFocusArea);
    setActiveEquipment(tempEquipment);
    setActiveMovementType(tempMovementType);
    setActiveDifficulty(tempDifficulty);
    setIsFilterModalOpen(false);
  };

  const handleOpenFilter = () => {
    setTempFocusArea(activeFocusArea);
    setTempEquipment(activeEquipment);
    setTempMovementType(activeMovementType);
    setTempDifficulty(activeDifficulty);
    setIsFilterModalOpen(true);
  };

  const handleSaveLog = async () => {
    if (!selectedExercise) return;
    setSubmittingLog(true);
    try {
      const estimatedCalories = Math.round(300 * (logDuration / 45));
      await api.post('/api/logs/workout', {
        workoutId: selectedExercise.id || selectedExercise._id,
        workoutName: selectedExercise.name,
        muscleGroup: selectedExercise.muscleGroup,
        durationMinutes: logDuration,
        caloriesBurned: estimatedCalories,
        notes: logNotes,
      });
      toast.success(`${selectedExercise.name} logged successfully! 💪`);
      setIsLogging(false);
      setLogNotes('');
      setSelectedExercise(null);
    } catch {
      toast.error('Failed to log workout.');
    } finally {
      setSubmittingLog(false);
    }
  };

  return (
    <div className="max-w-[85rem] mx-auto space-y-6 pb-12">
      {/* ── TOP HEADER ── */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase flex items-center gap-2">
            Exercises
          </h1>
          <p className="text-xs text-indigo-700 font-semibold mt-0.5">
            Explore {exercisesList.length} master exercises & log completed sessions
          </p>
        </div>
        <button
          id="toggle-search-btn"
          onClick={() => setShowSearchInput(!showSearchInput)}
          className="w-10 h-10 rounded-2xl bg-white border border-zinc-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:border-indigo-500/50 transition-all shadow-xs"
        >
          <Search className="w-5 h-5" />
        </button>
      </div>

      {/* Optional Search Bar */}
      {showSearchInput && (
        <div className="relative animate-in fade-in duration-200">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            id="exercise-search-bar"
            type="text"
            placeholder="Search exercises by name, muscle, equipment..."
            className="input pl-10 text-sm bg-white border-zinc-200 text-slate-900 w-full rounded-2xl py-3 shadow-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>
      )}

      {/* ── FILTER BUTTON PILL ── */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          id="open-filter-modal-btn"
          onClick={handleOpenFilter}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-zinc-200 text-slate-700 hover:text-slate-900 hover:border-indigo-500/50 font-semibold text-xs transition-all shadow-xs"
        >
          <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
          <span>
            Filter: {activeFocusArea === 'All' && activeEquipment === 'All' && activeMovementType === 'All' && activeDifficulty === 'All' ? `All (${filteredExercises.length})` : `${activeFocusArea !== 'All' ? activeFocusArea : ''} ${activeEquipment !== 'All' ? '· ' + activeEquipment : ''} ${activeMovementType !== 'All' ? '· ' + activeMovementType : ''} ${activeDifficulty !== 'All' ? '· ' + activeDifficulty : ''}`}
          </span>
        </button>

        {(activeFocusArea !== 'All' || activeEquipment !== 'All' || activeMovementType !== 'All' || activeDifficulty !== 'All') && (
          <button
            onClick={() => { setActiveFocusArea('All'); setActiveEquipment('All'); setActiveMovementType('All'); setActiveDifficulty('All'); setSearch(''); }}
            className="text-xs text-rose-600 hover:text-rose-700 font-semibold px-2.5 py-1"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* ── EXERCISES GRID (3 CARDS PER ROW) ── */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-500 tracking-wider uppercase">
            Exercises List ({filteredExercises.length})
          </p>
          <span className="text-[11px] text-indigo-700 font-bold bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
            {filteredExercises.length} Total Available
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(9)].map((_, i) => <div key={i} className="skeleton h-32 rounded-3xl" />)}
          </div>
        ) : filteredExercises.length === 0 ? (
          <div className="card text-center py-16 bg-white border-zinc-200 rounded-3xl">
            <Dumbbell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-sm font-medium">No exercises match your filter.</p>
            <button
              onClick={() => { setActiveFocusArea('All'); setActiveEquipment('All'); setActiveMovementType('All'); setActiveDifficulty('All'); setSearch(''); }}
              className="btn-secondary text-xs mt-3 px-4 py-2"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExercises.map((ex, i) => (
              <div
                key={ex.id || ex._id || i}
                onClick={() => { setSelectedExercise(ex); setIsLogging(false); }}
                className="bg-white hover:bg-[#fafafa] border border-zinc-200/90 hover:border-indigo-500/40 rounded-3xl p-3.5 flex items-center justify-between transition-all duration-200 cursor-pointer group shadow-xs hover:shadow-md"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Thumbnail */}
                  <div className="w-14 h-14 rounded-2xl bg-[#fafafa] border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center p-1.5 shadow-xs group-hover:scale-105 transition-transform">
                    <img
                      src={`/images/anatomy/anatomy_${getImageCategory(ex.muscleGroup)}.png`}
                      alt={ex.name}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>

                  {/* Details */}
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                        ex.movementType === 'Compound'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-purple-50 text-purple-700 border-purple-200'
                      }`}>
                        {ex.movementType}
                      </span>
                      {ex.difficulty && (
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-zinc-200">
                          {ex.difficulty}
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug truncate">
                      {ex.name}
                    </h3>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 flex-wrap">
                      <span className="font-semibold text-slate-700 truncate">{ex.muscleGroup}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500 truncate">{ex.equipment}</span>
                    </div>

                    {ex.secondaryMuscle && (
                      <p className="text-[10px] text-slate-500 font-medium truncate">
                        Secondary: {ex.secondaryMuscle}
                      </p>
                    )}
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0 ml-1.5" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── FILTER MODAL SHEET ── */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white border border-zinc-200 rounded-t-3xl sm:rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in slide-in-from-bottom duration-300">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Filter Exercises</h2>
                <p className="text-xs text-indigo-700 font-bold mt-0.5">{exercisesList.length} Unique Exercises in Database</p>
              </div>
              <button
                id="close-filter-modal-btn"
                onClick={() => setIsFilterModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 border border-zinc-200 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 scrollbar-none">
              {/* Movement Type Section */}
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5">Movement Type</h3>
                <div className="grid grid-cols-3 gap-2">
                  {['All', 'Compound', 'Isolation'].map((type) => (
                    <button
                      key={type}
                      onClick={() => setTempMovementType(type)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all text-center ${
                        tempMovementType === type
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-zinc-200'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Section */}
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5">Difficulty Level</h3>
                <div className="grid grid-cols-4 gap-2">
                  {difficultyOptions.map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setTempDifficulty(diff)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all text-center ${
                        tempDifficulty === diff
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-zinc-200'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Muscle Group Section */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Muscle Group</h3>
                  <span className="text-xs text-indigo-700 font-semibold">({tempFocusArea})</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {focusAreaOptions.map((area) => {
                    const isSelected = tempFocusArea === area;
                    return (
                      <button
                        key={area}
                        onClick={() => setTempFocusArea(area)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-zinc-200'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Equipment Section */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Equipment</h3>
                  <span className="text-xs text-indigo-700 font-semibold">({tempEquipment})</span>
                </div>

                <div className="space-y-2">
                  {equipmentOptions.map((eq) => {
                    const isSelected = tempEquipment === eq;
                    return (
                      <button
                        key={eq}
                        onClick={() => setTempEquipment(eq)}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-900 ring-1 ring-indigo-500'
                            : 'bg-[#fafafa] border-zinc-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="font-bold text-xs">{eq}</span>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Bottom Buttons */}
            <div className="p-4 border-t border-slate-100 bg-[#fafafa] flex flex-col gap-2">
              <button
                id="apply-filter-btn"
                onClick={handleApplyFilter}
                className="btn-primary w-full py-3 text-xs uppercase tracking-wider font-bold"
              >
                Save Filters
              </button>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="w-full py-2 bg-transparent hover:bg-slate-200 text-slate-500 hover:text-slate-900 font-semibold rounded-2xl transition-all text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── EXERCISE DETAIL & LOG MODAL ── */}
      {selectedExercise && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-zinc-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200">
            
            {/* Modal Top Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 bg-[#fafafa] flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wide">
                    {selectedExercise.muscleGroup}
                  </span>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wide">
                    {selectedExercise.movementType || 'Compound'}
                  </span>
                  {selectedExercise.difficulty && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 uppercase tracking-wide">
                      {selectedExercise.difficulty}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">{selectedExercise.name}</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  Master Exercise Guide & Performance Blueprint
                </p>
              </div>

              <button
                onClick={() => { setSelectedExercise(null); setIsLogging(false); }}
                className="w-9 h-9 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Scroll Area */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 scrollbar-none">
              
              {/* Tab Switcher */}
              <div className="flex bg-slate-100 p-1 rounded-2xl border border-zinc-200">
                <button
                  onClick={() => setIsLogging(false)}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    !isLogging ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-4 h-4" /> Form Guide & Specs
                </button>
                <button
                  onClick={() => setIsLogging(true)}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    isLogging ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" /> Log Completed Session
                </button>
              </div>

              {!isLogging ? (
                <>
                  {/* Visual Anatomy & Quick Specs Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                    {/* Anatomy Image */}
                    <div className="md:col-span-5 rounded-2xl bg-[#fafafa] border border-zinc-200 p-4 flex items-center justify-center min-h-[160px] shadow-xs relative group overflow-hidden">
                      <img
                        src={`/images/anatomy/anatomy_${getImageCategory(selectedExercise.muscleGroup)}.png`}
                        alt={selectedExercise.name}
                        className="w-full h-full max-h-44 object-contain group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                      <span className="absolute bottom-2 left-2 bg-slate-900/70 text-white text-[9px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                        Anatomy Diagram
                      </span>
                    </div>

                    {/* Muscle Activation Specs */}
                    <div className="md:col-span-7 bg-[#fafafa] p-4 rounded-2xl border border-zinc-200 flex flex-col justify-between space-y-2.5">
                      <div className="space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2 border-b border-zinc-200/80 pb-2">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5 shrink-0">
                            <Target className="w-3.5 h-3.5 text-indigo-600" /> Primary Target:
                          </span>
                          <span className="text-indigo-700 font-extrabold text-right">{selectedExercise.muscleGroup}</span>
                        </div>

                        <div className="flex items-start justify-between gap-2 border-b border-zinc-200/80 pb-2">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5 shrink-0">
                            <Layers className="w-3.5 h-3.5 text-indigo-600" /> Secondary Muscles:
                          </span>
                          <span className="text-slate-700 font-semibold text-right text-[11px]">
                            {selectedExercise.secondaryMuscle || getSecondaryMuscles(selectedExercise.muscleGroup, selectedExercise.name)}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-2 border-b border-zinc-200/80 pb-2">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5 shrink-0">
                            <Dumbbell className="w-3.5 h-3.5 text-purple-600" /> Equipment Needed:
                          </span>
                          <span className="text-slate-800 font-semibold text-right">{selectedExercise.equipment}</span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5 shrink-0">
                            <Flame className="w-3.5 h-3.5 text-orange-500" /> Calorie Burn Rate:
                          </span>
                          <span className="text-orange-600 font-bold text-right">~8 – 12 kcal / min</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 1. Step-By-Step Execution Guide */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-indigo-600" /> Step-by-Step How To Perform
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {getExecutionSteps(selectedExercise).map((s) => (
                        <div key={s.step} className="bg-[#fafafa] p-3.5 rounded-2xl border border-zinc-200 space-y-1.5">
                          <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center">
                            {s.step}
                          </div>
                          <h4 className="font-bold text-xs text-slate-900 leading-tight">{s.title}</h4>
                          <p className="text-[11px] text-slate-600 leading-normal">{s.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Pro Trainer Tips & Form Safety */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600" /> Pro Form Tips & Safety Cues
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {getProTips(selectedExercise).map((tip, idx) => {
                        const TipIcon = tip.icon;
                        return (
                          <div key={idx} className="bg-[#fafafa] p-3.5 rounded-2xl border border-zinc-200 space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                              <TipIcon className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>{tip.title}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-normal">{tip.desc}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Key Fitness Benefits */}
                  <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-200 space-y-2">
                    <h4 className="text-xs font-bold text-indigo-800 flex items-center gap-2 uppercase tracking-wider">
                      <Award className="w-4 h-4 text-indigo-600" /> Primary Workout Benefits
                    </h4>
                    <div className="space-y-1.5 text-xs">
                      {getBenefits(selectedExercise).map((b, i) => (
                        <div key={i} className="flex items-start gap-2 text-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                          <span className="text-[11px] leading-snug">{b}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => setIsLogging(true)}
                    className="btn-primary w-full py-3.5 text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 rounded-2xl"
                  >
                    <PlusCircle className="w-4 h-4" /> Log Completed Workout Session
                  </button>
                </>
              ) : (
                /* Inline Workout Log Form */
                <div className="space-y-4 pt-1">
                  <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs space-y-1">
                    <p className="font-bold text-indigo-800 flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-indigo-600" /> Log Session: {selectedExercise.name}
                    </p>
                    <p className="text-xs text-slate-600">Record your duration, estimated calories, and custom set performance notes.</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 mb-1.5 block">Workout Duration (Minutes)</label>
                      <div className="relative">
                        <Clock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="number"
                          min={1}
                          className="input pl-9 text-sm bg-white border-zinc-200 text-slate-900 rounded-xl"
                          value={logDuration}
                          onChange={(e) => setLogDuration(Number(e.target.value))}
                        />
                      </div>
                      <p className="text-xs text-indigo-700 font-semibold mt-1.5 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-orange-500" /> Estimated Calorie Burn: ~{Math.round(300 * (logDuration / 45))} kcal
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 mb-1.5 block">Session Notes & Performance (Optional)</label>
                      <textarea
                        rows={4}
                        placeholder="e.g. 4 sets of 12 reps @ 80kg. Strict 60s rest intervals. Peak pump achieved!"
                        className="input text-xs bg-white border-zinc-200 text-slate-900 resize-none rounded-xl p-3"
                        value={logNotes}
                        onChange={(e) => setLogNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setIsLogging(false)}
                      className="btn-secondary flex-1 py-3 text-xs font-bold rounded-2xl"
                    >
                      Back to Guide
                    </button>
                    <button
                      onClick={handleSaveLog}
                      disabled={submittingLog}
                      className="btn-primary flex-1 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 rounded-2xl shadow-md shadow-indigo-500/20"
                    >
                      {submittingLog ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <><CheckCircle className="w-4 h-4" /> Save Workout Log</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
