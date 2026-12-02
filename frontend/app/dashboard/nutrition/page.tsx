'use client';

import { useEffect, useState, useMemo } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import {
  Apple, Plus, Trash2, Search, X, Flame, Beef, Wheat, Droplets,
  ChevronDown, ChevronUp, Target, Camera, Sparkles, Upload, Loader2, CheckCircle2, Zap, ArrowRight
} from 'lucide-react';

const DEMO_SAMPLES = [
  {
    name: 'Chicken Biryani with Raita',
    calories: 580,
    proteinG: 34,
    carbsG: 68,
    fatG: 18,
    fiberG: 3.5,
    mealType: 'lunch',
    servingSize: '1 standard plate (~350g)',
    confidenceScore: 0.96,
    healthTip: 'High-protein aromatic meal. Moderate portion size for optimal caloric deficit while keeping protein high.',
    img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=60'
  },
  {
    name: 'Paneer Butter Masala with 2 Rotis',
    calories: 520,
    proteinG: 22,
    carbsG: 48,
    fatG: 26,
    fiberG: 6,
    mealType: 'dinner',
    servingSize: '1 bowl curry + 2 rotis',
    confidenceScore: 0.94,
    healthTip: 'Good vegetarian calcium and protein source. Pair with a side salad to boost digestive fiber.',
    img: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&auto=format&fit=crop&q=60'
  },
  {
    name: 'Protein Oatmeal with Berries',
    calories: 340,
    proteinG: 26,
    carbsG: 46,
    fatG: 5,
    fiberG: 7,
    mealType: 'breakfast',
    servingSize: '1 bowl (~300g)',
    confidenceScore: 0.98,
    healthTip: 'Superb sustained-energy breakfast packed with beta-glucan soluble fiber and antioxidant-rich berries.',
    img: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=500&auto=format&fit=crop&q=60'
  },
  {
    name: 'Avocado Toast with Poached Eggs',
    calories: 410,
    proteinG: 18,
    carbsG: 30,
    fatG: 24,
    fiberG: 8,
    mealType: 'breakfast',
    servingSize: '2 toasted slices with 2 eggs',
    confidenceScore: 0.95,
    healthTip: 'Rich in heart-healthy monounsaturated fats, choline for brain health, and complete amino acids.',
    img: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500&auto=format&fit=crop&q=60'
  }
];

interface NutritionLog {
  id: string;
  foodName: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  mealType: string;
  quantity: number;
  unit: string;
  date: string;
}

interface FoodItem {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  unit: string;
}

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const MACRO_COLORS = ['#4338ca', '#0284c7', '#d97706'];

// Default goals — overridden by per-user BMR/TDEE from backend
const DEFAULT_GOALS = { calorieGoal: 2000, proteinGoal: 120, carbsGoal: 225, fatGoal: 65 };

export default function NutritionPage() {
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [foodSearch, setFoodSearch] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [mealType, setMealType] = useState('breakfast');
  const [quantity, setQuantity] = useState('1');
  const [customFood, setCustomFood] = useState({ name: '', calories: '', proteinG: '', carbsG: '', fatG: '' });
  const [isCustom, setIsCustom] = useState(false);
  const [adding, setAdding] = useState(false);
  const [expandedMeal, setExpandedMeal] = useState<string | null>('breakfast');
  
  // AI Food Scanner States
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [scanImagePreview, setScanImagePreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scannerMealType, setScannerMealType] = useState('lunch');
  const [scanResult, setScanResult] = useState<{
    foodName: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    mealType: string;
    servingSize: string;
    confidenceScore: number;
    healthTip: string;
  } | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];

  const fetchData = () => {
    Promise.all([
      api.get(`/api/nutrition?date=${todayStr}`),
      api.get('/api/nutrition/weekly'),
      api.get('/api/nutrition/foods'),
    ]).then(([logsRes, weeklyRes, foodsRes]) => {
      setLogs(logsRes.data.logs || []);
      setWeeklyData(weeklyRes.data.weeklyData || []);
      setFoods(foodsRes.data.foods || []);
      // Use personalized BMR/TDEE goals returned by backend
      if (logsRes.data.goals) setGoals(logsRes.data.goals);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const filteredFoods = useMemo(() => {
    const q = foodSearch.toLowerCase();
    if (!q) return foods.slice(0, 12);
    return foods.filter(f => f.name.toLowerCase().includes(q));
  }, [foodSearch, foods]);

  const totals = useMemo(() => {
    return logs.reduce(
      (acc, l) => ({
        calories: acc.calories + l.calories,
        proteinG: acc.proteinG + l.proteinG,
        carbsG: acc.carbsG + l.carbsG,
        fatG: acc.fatG + l.fatG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
    );
  }, [logs]);

  const macroData = [
    { name: 'Protein', value: Math.round(totals.proteinG), goal: goals.proteinGoal },
    { name: 'Carbs', value: Math.round(totals.carbsG), goal: goals.carbsGoal },
    { name: 'Fat', value: Math.round(totals.fatG), goal: goals.fatGoal },
  ];

  const pieData = macroData.map(m => ({ name: m.name, value: m.value * (m.name === 'Protein' ? 4 : m.name === 'Carbs' ? 4 : 9) }));

  const handleSelectFood = (food: FoodItem) => {
    setSelectedFood(food);
    setQuantity('1');
    setFoodSearch('');
  };

  const handleAddLog = async () => {
    setAdding(true);
    try {
      const food = isCustom ? {
        foodName: customFood.name,
        calories: Number(customFood.calories),
        proteinG: Number(customFood.proteinG) || 0,
        carbsG: Number(customFood.carbsG) || 0,
        fatG: Number(customFood.fatG) || 0,
        fiberG: 0,
        unit: 'serving',
      } : selectedFood ? {
        foodName: selectedFood.name,
        calories: Math.round(selectedFood.calories * Number(quantity)),
        proteinG: selectedFood.proteinG * Number(quantity),
        carbsG: selectedFood.carbsG * Number(quantity),
        fatG: selectedFood.fatG * Number(quantity),
        fiberG: selectedFood.fiberG * Number(quantity),
        unit: selectedFood.unit,
      } : null;

      if (!food) { toast.error('Select or enter a food item.'); return; }

      await api.post('/api/nutrition', {
        ...food,
        mealType,
        quantity: Number(quantity),
        date: new Date().toISOString(),
      });
      toast.success(`${food.foodName} added! 🍎`);
      setShowAddModal(false);
      setSelectedFood(null);
      setIsCustom(false);
      setCustomFood({ name: '', calories: '', proteinG: '', carbsG: '', fatG: '' });
      fetchData();
    } catch {
      toast.error('Failed to add nutrition log.');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/api/nutrition/${id}`);
      setLogs(prev => prev.filter(l => l.id !== id));
      toast.success('Removed!');
    } catch {
      toast.error('Failed to delete.');
    }
  };

  const logsByMeal: Record<string, NutritionLog[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
  logs.forEach(l => { if (logsByMeal[l.mealType]) logsByMeal[l.mealType].push(l); });

  const caloriePct = Math.min(100, Math.round((totals.calories / goals.calorieGoal) * 100));

  // Handle image upload from user device
  const handleImageUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setScanImagePreview(base64);
      executeScanApi(base64, file.type);
    };
    reader.readAsDataURL(file);
  };

  const executeScanApi = async (base64: string, mimeType = 'image/jpeg') => {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await api.post('/api/nutrition/scan', { imageBase64: base64, mimeType });
      if (res.data?.analysis) {
        setScanResult(res.data.analysis);
        if (res.data.analysis.mealType) setScannerMealType(res.data.analysis.mealType);
        toast.success(`Identified: ${res.data.analysis.foodName}! 🥗`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to analyze food photo.');
    } finally {
      setScanning(false);
    }
  };

  const handleSelectSample = (sample: typeof DEMO_SAMPLES[0]) => {
    setScanImagePreview(sample.img);
    setScanning(true);
    setScanResult(null);
    setTimeout(() => {
      setScanResult({
        foodName: sample.name,
        calories: sample.calories,
        proteinG: sample.proteinG,
        carbsG: sample.carbsG,
        fatG: sample.fatG,
        fiberG: sample.fiberG,
        mealType: sample.mealType,
        servingSize: sample.servingSize,
        confidenceScore: sample.confidenceScore,
        healthTip: sample.healthTip,
      });
      setScannerMealType(sample.mealType);
      setScanning(false);
      toast.success(`Analyzed: ${sample.name}! ✨`);
    }, 900);
  };

  const handleLogScannedMeal = async () => {
    if (!scanResult) return;
    setAdding(true);
    try {
      await api.post('/api/nutrition', {
        foodName: scanResult.foodName,
        calories: scanResult.calories,
        proteinG: scanResult.proteinG,
        carbsG: scanResult.carbsG,
        fatG: scanResult.fatG,
        fiberG: scanResult.fiberG,
        mealType: scannerMealType,
        quantity: 1,
        unit: scanResult.servingSize || 'serving',
        notes: `AI Lens: ${scanResult.healthTip}`,
        date: new Date().toISOString(),
      });
      toast.success(`${scanResult.foodName} logged to daily nutrition! 🎉`);
      setShowScannerModal(false);
      setScanResult(null);
      setScanImagePreview(null);
      fetchData();
    } catch {
      toast.error('Failed to log meal.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase flex items-center gap-2">
            <Apple className="w-7 h-7 text-indigo-600" />
            Nutrition Tracker
          </h1>
          <p className="text-xs text-indigo-700 font-semibold mt-0.5">
            Track your daily meals, macros & calorie intake
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href="/dashboard/nutrition/scanner"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-indigo-600 via-indigo-600 to-green-600 text-white shadow-md shadow-indigo-500/25 hover:shadow-lg hover:brightness-105 active:scale-95 transition-all"
          >
            <Camera className="w-4 h-4" /> AI Food Scanner
            <span className="bg-white/20 text-[10px] px-1.5 py-0.5 rounded-md font-extrabold uppercase">Vision</span>
          </a>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary py-2.5 px-4 text-xs font-bold shadow-md shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" /> Log Meal
          </button>
        </div>
      </div>

      {/* AI Smart Food Scanner Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 border border-indigo-500/30 shadow-lg text-white">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 px-2.5 py-1 rounded-lg text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> AI Food Scanner · Zero Manual Typing
            </div>
            <h2 className="text-xl font-black tracking-tight text-white">
              Snap a Food Photo, Get Instant Calorie &amp; Macro Breakdown 📸
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Upload or snap a photo of any meal (Biryani, Dosa, Protein Shake, Salads). Automatically identifies the dish, estimates portion sizes, and logs macros in one tap.
            </p>
          </div>
          <a
            href="/dashboard/nutrition/scanner"
            className="shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-500/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Camera className="w-4 h-4" /> Open Food Scanner
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Calorie Ring + Macros */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Calorie Goal */}
        <div className="bg-white border border-zinc-200/90 rounded-3xl p-5 flex flex-col items-center justify-center shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Daily Calories</p>
          <div className="relative w-36 h-36 min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <PieChart>
                <Pie
                  data={[
                    { value: totals.calories },
                    { value: Math.max(0, goals.calorieGoal - totals.calories) },
                  ]}
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={48}
                  outerRadius={66}
                  dataKey="value"
                  strokeWidth={0}
                >
                  <Cell fill="#4338ca" />
                  <Cell fill="#e2e8f0" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-2xl font-black text-slate-900">{Math.round(totals.calories)}</p>
              <p className="text-[10px] text-slate-500">/ {goals.calorieGoal} kcal</p>
            </div>
          </div>
          <div className="flex gap-4 mt-3 text-center">
            <div>
              <p className="text-sm font-bold text-indigo-700">{goals.calorieGoal - Math.round(totals.calories)}</p>
              <p className="text-[10px] text-slate-500">Remaining</p>
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-700">{caloriePct}%</p>
              <p className="text-[10px] text-slate-500">of Goal</p>
            </div>
          </div>
        </div>

        {/* Macro Bars */}
        <div className="bg-white border border-zinc-200/90 rounded-3xl p-5 space-y-4 shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Macros Today</p>
          {[
            { name: 'Protein', value: Math.round(totals.proteinG), goal: goals.proteinGoal, unit: 'g', textColor: 'text-indigo-700', barColor: 'from-indigo-500 to-indigo-600', icon: Beef },
            { name: 'Carbs', value: Math.round(totals.carbsG), goal: goals.carbsGoal, unit: 'g', textColor: 'text-sky-700', barColor: 'from-sky-500 to-blue-600', icon: Wheat },
            { name: 'Fat', value: Math.round(totals.fatG), goal: goals.fatGoal, unit: 'g', textColor: 'text-amber-700', barColor: 'from-amber-500 to-orange-500', icon: Droplets },
          ].map(({ name, value, goal, unit, textColor, barColor, icon: Icon }) => (
            <div key={name}>
              <div className="flex justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <Icon className={`w-3.5 h-3.5 ${textColor}`} />
                  <span className="text-xs font-semibold text-slate-800">{name}</span>
                </div>
                <span className={`text-xs font-bold ${textColor}`}>{value}/{goal}{unit}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full bg-gradient-to-r ${barColor} transition-all`}
                  style={{ width: `${Math.min(100, (value / goal) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Macro Pie */}
        <div className="bg-white border border-zinc-200/90 rounded-3xl p-5 shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Macro Split</p>
          <div className="h-36 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <PieChart>
                <Pie data={pieData.filter(d => d.value > 0)} dataKey="value" innerRadius={35} outerRadius={62} strokeWidth={2} stroke="#ffffff">
                  {pieData.map((_, idx) => <Cell key={idx} fill={MACRO_COLORS[idx]} />)}
                </Pie>
                <Tooltip formatter={(v: any) => `${v} kcal`} contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mt-1">
            {['Protein', 'Carbs', 'Fat'].map((m, i) => (
              <span key={m} className="text-[10px] flex items-center gap-1 text-slate-600 font-semibold">
                <span className="w-2 h-2 rounded-full inline-block" style={{ background: MACRO_COLORS[i] }} />
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly Calorie Chart */}
      {weeklyData.length > 0 && (
        <div className="bg-white border border-zinc-200/90 rounded-3xl p-5 shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Weekly Calories</p>
          <div className="h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <BarChart data={weeklyData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '12px', color: '#0f172a' }} />
                <Bar dataKey="calories" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Meals Log */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Today's Meals</p>
        {MEAL_TYPES.map((meal) => {
          const mealLogs = logsByMeal[meal];
          const mealCals = mealLogs.reduce((s, l) => s + l.calories, 0);
          const expanded = expandedMeal === meal;
          return (
            <div key={meal} className="bg-white border border-zinc-200/90 rounded-3xl overflow-hidden shadow-xs">
              <button
                onClick={() => setExpandedMeal(expanded ? null : meal)}
                className="w-full flex items-center justify-between p-4 hover:bg-[#fafafa] transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">
                    {meal === 'breakfast' ? '🌅' : meal === 'lunch' ? '☀️' : meal === 'dinner' ? '🌙' : '🍎'}
                  </span>
                  <div className="text-left">
                    <p className="font-bold text-sm text-slate-900 capitalize">{meal}</p>
                    <p className="text-xs text-slate-500">{mealLogs.length} items · {mealCals} kcal</p>
                  </div>
                </div>
                {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>
              {expanded && (
                <div className="px-4 pb-4 space-y-2">
                  {mealLogs.length === 0 ? (
                    <p className="text-slate-500 text-sm text-center py-3">No items logged for {meal}</p>
                  ) : (
                    mealLogs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between p-3 bg-[#fafafa] rounded-2xl border border-zinc-200/60">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{log.foodName}</p>
                          <p className="text-xs text-slate-500">
                            {log.calories} kcal · P:{Math.round(log.proteinG)}g · C:{Math.round(log.carbsG)}g · F:{Math.round(log.fatG)}g
                          </p>
                        </div>
                        <button onClick={() => handleDelete(log.id)} className="text-rose-500/70 hover:text-rose-600 transition-colors ml-2">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                  <button
                    onClick={() => { setMealType(meal); setShowAddModal(true); }}
                    className="w-full py-2 rounded-xl border border-dashed border-slate-300 text-slate-500 hover:text-indigo-700 hover:border-indigo-500/50 text-xs transition-all font-semibold"
                  >
                    + Add to {meal}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Meal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-3xl w-full max-w-lg shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Log Meal</h3>
              <button onClick={() => { setShowAddModal(false); setSelectedFood(null); setIsCustom(false); }} className="text-slate-400 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {/* Meal Type */}
              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2 block">Meal Type</label>
                <div className="flex gap-2 flex-wrap">
                  {MEAL_TYPES.map(m => (
                    <button
                      key={m}
                      onClick={() => setMealType(m)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all border ${
                        mealType === m ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-[#fafafa] border-zinc-200 text-slate-600'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggle custom */}
              <div className="flex gap-2">
                <button
                  onClick={() => setIsCustom(false)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${!isCustom ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-[#fafafa] border-zinc-200 text-slate-600'}`}
                >
                  Search Food DB
                </button>
                <button
                  onClick={() => setIsCustom(true)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${isCustom ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-[#fafafa] border-zinc-200 text-slate-600'}`}
                >
                  Custom Food
                </button>
              </div>

              {!isCustom ? (
                <>
                  {/* Food Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search food..."
                      value={foodSearch}
                      onChange={e => setFoodSearch(e.target.value)}
                      className="w-full pl-9 py-2.5 rounded-xl bg-[#fafafa] border border-zinc-200 text-slate-900 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  {selectedFood ? (
                    <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{selectedFood.name}</p>
                          <p className="text-xs text-slate-600 mt-1">
                            {selectedFood.calories} kcal · P:{selectedFood.proteinG}g · C:{selectedFood.carbsG}g · F:{selectedFood.fatG}g
                            <span className="ml-2 text-slate-500">per {selectedFood.unit}</span>
                          </p>
                        </div>
                        <button onClick={() => setSelectedFood(null)} className="text-slate-400 hover:text-slate-900">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <label className="text-xs text-slate-600">Quantity:</label>
                        <input
                          type="number"
                          min={0.5} step={0.5}
                          value={quantity}
                          onChange={e => setQuantity(e.target.value)}
                          className="w-20 text-center bg-white border border-zinc-200 rounded-lg py-1 text-sm text-slate-900 font-bold"
                        />
                        <span className="text-xs text-slate-500">{selectedFood.unit}(s)</span>
                        <span className="ml-auto text-sm font-bold text-indigo-700">
                          = {Math.round(selectedFood.calories * Number(quantity))} kcal
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto">
                      {filteredFoods.map((food, i) => (
                        <button
                          key={i}
                          onClick={() => handleSelectFood(food)}
                          className="w-full text-left p-3 rounded-xl bg-[#fafafa] hover:bg-slate-100 border border-zinc-200/80 hover:border-indigo-500/40 transition-all"
                        >
                          <p className="text-sm font-semibold text-slate-900">{food.name}</p>
                          <p className="text-xs text-slate-500">{food.calories} kcal · P:{food.proteinG}g · C:{food.carbsG}g · F:{food.fatG}g per {food.unit}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  {[
                    { label: 'Food Name', field: 'name', type: 'text', placeholder: 'e.g. Idli (2 pieces)' },
                    { label: 'Calories (kcal)', field: 'calories', type: 'number', placeholder: '0' },
                    { label: 'Protein (g)', field: 'proteinG', type: 'number', placeholder: '0' },
                    { label: 'Carbs (g)', field: 'carbsG', type: 'number', placeholder: '0' },
                    { label: 'Fat (g)', field: 'fatG', type: 'number', placeholder: '0' },
                  ].map(({ label, field, type, placeholder }) => (
                    <div key={field}>
                      <label className="text-xs text-slate-600 font-bold mb-1 block">{label}</label>
                      <input
                        type={type}
                        placeholder={placeholder}
                        value={(customFood as any)[field]}
                        onChange={e => setCustomFood(prev => ({ ...prev, [field]: e.target.value }))}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#fafafa] border border-zinc-200 text-slate-900 text-sm outline-none focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-5 border-t border-slate-100">
              <button
                onClick={handleAddLog}
                disabled={adding || (!selectedFood && !isCustom) || (isCustom && !customFood.name)}
                className="btn-primary w-full py-3 text-xs uppercase tracking-wider font-bold shadow-md shadow-indigo-500/20"
              >
                {adding ? 'Adding...' : 'Add to Log'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* AI Food Lens Scanner Modal */}
      {showScannerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-3xl w-full max-w-xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm uppercase tracking-wide text-white flex items-center gap-2">
                    AI Food Lens Scanner
                    <span className="bg-indigo-500 text-slate-950 text-[10px] px-2 py-0.5 rounded-full font-black">
                      VISION
                    </span>
                  </h3>
                  <p className="text-[11px] text-indigo-300 font-medium">Instant calorie & macro analysis from meal photo</p>
                </div>
              </div>
              <button
                onClick={() => { setShowScannerModal(false); setScanResult(null); setScanImagePreview(null); }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto flex-1 space-y-5">
              {/* Image Upload Dropzone */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">
                  1. Upload Food Photo / Camera
                </label>
                <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50/70 rounded-2xl p-5 cursor-pointer transition-all group overflow-hidden">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                  />

                  {scanImagePreview ? (
                    <div className="relative w-full h-52 rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center">
                      <img
                        src={scanImagePreview}
                        alt="Scanned Food"
                        className="w-full h-full object-cover"
                      />
                      {scanning && (
                        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-3">
                          {/* Laser Scanning Beam Line */}
                          <div className="w-full h-1 bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-lg shadow-indigo-400/50 animate-bounce" />
                          <div className="flex items-center gap-2 text-indigo-400 font-extrabold text-xs">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Analyzing Calories & Nutrients...</span>
                          </div>
                        </div>
                      )}
                      <div className="absolute top-2 right-2 bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                        Tap to change image
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        Drop your food image here, or <span className="text-indigo-600 underline">Browse</span>
                      </p>
                      <p className="text-[11px] text-slate-500">Supports JPG, PNG, WEBP · Mobile Camera supported</p>
                    </div>
                  )}
                </label>
              </div>

              {/* Sample Dish Presets */}
              {!scanResult && (
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Or Try a Quick Demo Dish:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {DEMO_SAMPLES.map((sample) => (
                      <button
                        key={sample.name}
                        onClick={() => handleSelectSample(sample)}
                        disabled={scanning}
                        className="flex items-center gap-2 p-2.5 rounded-xl border border-zinc-200/90 hover:border-indigo-500/50 bg-[#fafafa] hover:bg-indigo-50/50 text-left transition-all text-xs font-semibold text-slate-800 group"
                      >
                        <span className="text-base shrink-0">
                          {sample.name.includes('Biryani') ? '🍗' : sample.name.includes('Paneer') ? '🧀' : sample.name.includes('Oatmeal') ? '🥣' : '🥑'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-slate-900 group-hover:text-indigo-700">{sample.name}</p>
                          <p className="text-[10px] text-slate-500">~{sample.calories} kcal</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Scan Results Card */}
              {scanResult && (
                <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4.5 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-indigo-800 text-xs font-extrabold uppercase">
                        <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                        Food Identified
                      </div>
                      <h4 className="text-lg font-black text-slate-900 mt-0.5">{scanResult.foodName}</h4>
                      <p className="text-xs text-slate-600 font-medium">Estimated Serving: {scanResult.servingSize}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-black text-indigo-700">{scanResult.calories}</span>
                      <span className="text-xs font-bold text-indigo-800 ml-1">kcal</span>
                      {scanResult.confidenceScore && (
                        <p className="text-[10px] text-indigo-700 font-extrabold">
                          {Math.round(scanResult.confidenceScore * 100)}% Match
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Macros Breakdown */}
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-white rounded-xl p-2 border border-zinc-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Protein</p>
                      <p className="text-sm font-black text-indigo-700">{Math.round(scanResult.proteinG)}g</p>
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-zinc-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Carbs</p>
                      <p className="text-sm font-black text-sky-700">{Math.round(scanResult.carbsG)}g</p>
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-zinc-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Fat</p>
                      <p className="text-sm font-black text-amber-700">{Math.round(scanResult.fatG)}g</p>
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-zinc-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Fiber</p>
                      <p className="text-sm font-black text-indigo-700">{Math.round(scanResult.fiberG)}g</p>
                    </div>
                  </div>

                  {/* Health Tip */}
                  {scanResult.healthTip && (
                    <div className="bg-white/80 rounded-xl p-3 border border-indigo-200 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-indigo-950 font-bold">Nutrition Insight: </strong>
                        {scanResult.healthTip}
                      </div>
                    </div>
                  )}

                  {/* Meal Category Select */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5 block">
                      Assign to Meal:
                    </label>
                    <div className="flex gap-2">
                      {MEAL_TYPES.map((m) => (
                        <button
                          key={m}
                          onClick={() => setScannerMealType(m)}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-bold capitalize transition-all border ${
                            scannerMealType === m
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                              : 'bg-white border-zinc-200 text-slate-700 hover:bg-[#fafafa]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="p-5 border-t border-slate-100 flex items-center justify-end gap-3 bg-[#fafafa]/50">
              <button
                onClick={() => { setShowScannerModal(false); setScanResult(null); setScanImagePreview(null); }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleLogScannedMeal}
                disabled={!scanResult || adding}
                className="btn-primary px-6 py-2.5 text-xs font-extrabold uppercase tracking-wide shadow-md shadow-indigo-500/25 flex items-center gap-2 disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                {adding ? 'Logging Meal...' : 'Log This Meal to Tracker'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
