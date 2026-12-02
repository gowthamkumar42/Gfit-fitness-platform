'use client';

import { useState, useRef, useCallback } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import {
  Camera, Upload, Sparkles, Loader2, CheckCircle2, Zap, ArrowLeft,
  Flame, Beef, Wheat, Droplets, Leaf, RotateCcw, Info, ChevronRight,
  Apple, Target, TrendingUp, Shield
} from 'lucide-react';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

const DEMO_SAMPLES = [
  {
    name: 'Chicken Biryani with Raita',
    emoji: '🍗',
    calories: 580,
    proteinG: 34,
    carbsG: 68,
    fatG: 18,
    fiberG: 3.5,
    mealType: 'lunch',
    servingSize: '1 standard plate (~350g)',
    confidenceScore: 0.96,
    healthTip: 'High-protein aromatic meal. Moderate portion size for optimal caloric deficit while keeping protein high.',
    img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=700&auto=format&fit=crop&q=80',
    tags: ['High Protein', 'Indian'],
  },
  {
    name: 'Paneer Butter Masala + Rotis',
    emoji: '🧀',
    calories: 520,
    proteinG: 22,
    carbsG: 48,
    fatG: 26,
    fiberG: 6,
    mealType: 'dinner',
    servingSize: '1 bowl curry + 2 rotis',
    confidenceScore: 0.94,
    healthTip: 'Good vegetarian calcium and protein source. Pair with a side salad to boost digestive fiber.',
    img: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=700&auto=format&fit=crop&q=80',
    tags: ['Vegetarian', 'Indian'],
  },
  {
    name: 'Protein Oatmeal with Berries',
    emoji: '🥣',
    calories: 340,
    proteinG: 26,
    carbsG: 46,
    fatG: 5,
    fiberG: 7,
    mealType: 'breakfast',
    servingSize: '1 bowl (~300g)',
    confidenceScore: 0.98,
    healthTip: 'Superb sustained-energy breakfast packed with beta-glucan soluble fiber and antioxidant-rich berries.',
    img: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=700&auto=format&fit=crop&q=80',
    tags: ['High Fiber', 'Clean Eat'],
  },
  {
    name: 'Avocado Toast + Poached Eggs',
    emoji: '🥑',
    calories: 410,
    proteinG: 18,
    carbsG: 30,
    fatG: 24,
    fiberG: 8,
    mealType: 'breakfast',
    servingSize: '2 toasted slices + 2 eggs',
    confidenceScore: 0.95,
    healthTip: 'Rich in heart-healthy monounsaturated fats, choline for brain health, and complete amino acids.',
    img: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=700&auto=format&fit=crop&q=80',
    tags: ['Healthy Fats', 'High Fiber'],
  },
  {
    name: 'Masala Dosa with Sambar',
    emoji: '🫓',
    calories: 280,
    proteinG: 8,
    carbsG: 52,
    fatG: 6,
    fiberG: 4,
    mealType: 'breakfast',
    servingSize: '1 large dosa + 1 cup sambar',
    confidenceScore: 0.93,
    healthTip: 'Fermented rice and lentil batter provides good probiotics. Sambar adds legume protein and vegetable nutrients.',
    img: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=700&auto=format&fit=crop&q=80',
    tags: ['South Indian', 'Light'],
  },
  {
    name: 'Grilled Chicken Salad Bowl',
    emoji: '🥗',
    calories: 350,
    proteinG: 40,
    carbsG: 18,
    fatG: 12,
    fiberG: 6,
    mealType: 'lunch',
    servingSize: '1 large bowl (~400g)',
    confidenceScore: 0.97,
    healthTip: 'Excellent lean protein-to-carb ratio — ideal for muscle recovery post-workout. Add olive oil dressing for healthy fats.',
    img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=700&auto=format&fit=crop&q=80',
    tags: ['Lean Protein', 'Low Carb'],
  },
];

interface ScanResult {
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
}

export default function FoodScannerPage() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [mealType, setMealType] = useState('lunch');
  const [logging, setLogging] = useState(false);
  const [logged, setLogged] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetScanner = () => {
    setImagePreview(null);
    setScanResult(null);
    setScanError(null);
    setLogged(false);
  };

  const executeScanApi = async (base64: string, mimeType = 'image/jpeg') => {
    setScanning(true);
    setScanResult(null);
    setScanError(null);
    setLogged(false);
    try {
      const res = await api.post('/api/nutrition/scan', { imageBase64: base64, mimeType: mimeType || 'image/jpeg' });
      if (res.data?.analysis) {
        setScanResult(res.data.analysis);
        if (res.data.analysis.mealType) setMealType(res.data.analysis.mealType);
        toast.success(`Identified: ${res.data.analysis.foodName}!`);
      } else {
        setScanError('Could not identify food in this photo. Please try another photo.');
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Failed to analyze photo. Please check that the backend is running and try again.';
      setScanError(msg);
      toast.error(msg);
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      return;
    }
    const mime = file.type || 'image/jpeg';
    setImageMime(mime);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      executeScanApi(base64, mime);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileChange(file);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDemoSample = (sample: typeof DEMO_SAMPLES[0]) => {
    setImagePreview(sample.img);
    setScanResult(null);
    setLogged(false);
    setScanning(true);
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
      setMealType(sample.mealType);
      setScanning(false);
      toast.success(`Analyzed: ${sample.name}`);
    }, 1100);
  };

  const handleLogMeal = async () => {
    if (!scanResult) return;
    setLogging(true);
    try {
      await api.post('/api/nutrition', {
        foodName: scanResult.foodName,
        calories: scanResult.calories,
        proteinG: scanResult.proteinG,
        carbsG: scanResult.carbsG,
        fatG: scanResult.fatG,
        fiberG: scanResult.fiberG,
        mealType,
        quantity: 1,
        unit: scanResult.servingSize || 'serving',
        notes: `AI Food Scanner: ${scanResult.healthTip}`,
        date: new Date().toISOString(),
      });
      setLogged(true);
      toast.success(`${scanResult.foodName} logged to nutrition tracker!`);
    } catch {
      toast.error('Failed to log meal. Try again.');
    } finally {
      setLogging(false);
    }
  };

  const confidencePct = scanResult ? Math.round(scanResult.confidenceScore * 100) : 0;
  const confidenceColor =
    confidencePct >= 90
      ? 'text-indigo-600 bg-indigo-50 border-indigo-200'
      : confidencePct >= 75
      ? 'text-amber-600 bg-amber-50 border-amber-200'
      : 'text-rose-600 bg-rose-50 border-rose-200';

  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white px-6 py-5 border-b border-indigo-500/20">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard/nutrition"
              className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Nutrition
            </Link>
            <div className="w-px h-5 bg-slate-700" />
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                <Camera className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h1 className="text-base font-black tracking-tight text-white flex items-center gap-2">
                  AI Food Scanner
                  <span className="bg-indigo-500 text-white text-[10px] px-2 py-0.5 rounded-full font-black uppercase">
                    Smart AI
                  </span>
                </h1>
                <p className="text-[11px] text-indigo-300 font-medium">
                  Instant calorie &amp; macro detection from any meal photo
                </p>
              </div>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <Shield className="w-3.5 h-3.5 text-indigo-400" />
            Instant Macro Breakdown
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

          {/* LEFT: Upload + Scan Result */}
          <div className="xl:col-span-3 space-y-5">

            {/* Upload Zone */}
            <div className="bg-white border border-zinc-200/90 rounded-3xl overflow-hidden shadow-xs">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <p className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-indigo-600" />
                  Upload Food Photo
                </p>
                {imagePreview && (
                  <button
                    onClick={resetScanner}
                    className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-600 transition-colors font-semibold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                )}
              </div>
              <div className="p-5">
                <label
                  className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 overflow-hidden group ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-50/80 scale-[1.01]'
                      : 'border-indigo-300 hover:border-indigo-500 bg-indigo-50/30 hover:bg-indigo-50/60'
                  }`}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileChange(file);
                    }}
                  />

                  {imagePreview ? (
                    <div className="relative w-full" style={{ minHeight: '280px' }}>
                      <img
                        src={imagePreview}
                        alt="Food preview"
                        className="w-full h-72 object-cover"
                      />
                      {scanning && (
                        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm flex flex-col items-center justify-center space-y-4">
                          <div
                            className="w-full h-0.5 bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-lg shadow-indigo-400/60"
                            style={{ animation: 'scanpulse 1.4s ease-in-out infinite' }}
                          />
                          <div className="flex flex-col items-center gap-2 text-white">
                            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                            <p className="text-sm font-extrabold text-indigo-400 uppercase tracking-wider">
                              Analyzing Nutrients...
                            </p>
                            <p className="text-xs text-slate-300">Detecting food, portions & macros</p>
                          </div>
                        </div>
                      )}
                      {!scanning && scanResult && (
                        <div className="absolute top-3 left-3 bg-indigo-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Analyzed
                        </div>
                      )}
                      <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                        Click to change photo
                      </div>
                    </div>
                  ) : (
                    <div className="py-14 px-6 text-center space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-sm">
                        <Camera className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="text-base font-bold text-slate-800">Drop your food photo here</p>
                        <p className="text-sm text-slate-500 mt-0.5">
                          or{' '}
                          <span className="text-indigo-600 underline font-semibold">browse files</span>
                          {' '}· Camera supported on mobile
                        </p>
                      </div>
                      <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400 font-medium">
                        <span>JPG</span><span>·</span><span>PNG</span><span>·</span><span>WEBP</span><span>·</span><span>HEIC</span>
                      </div>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Scanning skeleton */}
            {scanning && !scanResult && (
              <div className="bg-white border border-zinc-200/90 rounded-3xl p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                  <p className="font-bold text-slate-800 text-sm">Analyzing your meal...</p>
                </div>
                {[85, 70, 55].map((w, i) => (
                  <div key={i} className="h-3.5 rounded-full bg-slate-100 animate-pulse" style={{ width: `${w}%` }} />
                ))}
              </div>
            )}

            {/* Scan Error Banner with Retry */}
            {scanError && !scanning && (
              <div className="bg-rose-50 border border-rose-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-rose-800 text-sm">Analysis failed</p>
                  <p className="text-xs text-rose-700 mt-0.5">{scanError}</p>
                </div>
                {imagePreview && imagePreview.startsWith('data:image/') && (
                  <button
                    onClick={() => executeScanApi(imagePreview, imageMime)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retry Analysis
                  </button>
                )}
              </div>
            )}

            {/* Scan Result Card */}
            {scanResult && !scanning && (
              <div className="bg-white border border-zinc-200/90 rounded-3xl overflow-hidden shadow-xs">
                {/* Result header */}
                <div className="bg-gradient-to-r from-indigo-600 to-indigo-600 px-5 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white">
                    <CheckCircle2 className="w-5 h-5" />
                    <div>
                      <p className="font-black text-sm">Food Identified!</p>
                      <p className="text-indigo-100 text-[11px]">Meal analysis complete</p>
                    </div>
                  </div>
                  <div className={`border rounded-xl px-3 py-1.5 text-xs font-extrabold ${confidenceColor}`}>
                    {confidencePct}% Match
                  </div>
                </div>

                <div className="p-5 space-y-5">
                  {/* Name + calories */}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-black text-slate-900">{scanResult.foodName}</h2>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5" />
                        Estimated serving: {scanResult.servingSize}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-3xl font-black text-indigo-700">{scanResult.calories}</p>
                      <p className="text-xs font-bold text-indigo-800">kcal</p>
                    </div>
                  </div>

                  {/* Macro grid */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: 'Protein', value: Math.round(scanResult.proteinG), color: 'text-indigo-700', bg: 'bg-indigo-50 border-indigo-200', icon: Beef },
                      { label: 'Carbs', value: Math.round(scanResult.carbsG), color: 'text-sky-700', bg: 'bg-sky-50 border-sky-200', icon: Wheat },
                      { label: 'Fat', value: Math.round(scanResult.fatG), color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', icon: Droplets },
                      { label: 'Fiber', value: Math.round(scanResult.fiberG), color: 'text-indigo-700', bg: 'bg-indigo-50 border-indigo-200', icon: Leaf },
                    ].map(({ label, value, color, bg, icon: Icon }) => (
                      <div key={label} className={`border rounded-2xl p-3 text-center ${bg}`}>
                        <Icon className={`w-4 h-4 mx-auto mb-1 ${color}`} />
                        <p className={`text-lg font-black ${color}`}>{value}g</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase">{label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Energy bar */}
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 font-semibold mb-1.5">
                      <span>Macro energy distribution</span>
                      <span>{scanResult.calories} kcal total</span>
                    </div>
                    <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
                      {(() => {
                        const pCal = scanResult.proteinG * 4;
                        const cCal = scanResult.carbsG * 4;
                        const fCal = scanResult.fatG * 9;
                        const total = pCal + cCal + fCal || 1;
                        return [
                          { pct: (pCal / total) * 100, color: 'bg-indigo-500' },
                          { pct: (cCal / total) * 100, color: 'bg-sky-500' },
                          { pct: (fCal / total) * 100, color: 'bg-amber-500' },
                        ].map(({ pct, color }, i) => (
                          <div key={i} className={`${color} rounded-full`} style={{ width: `${pct}%` }} />
                        ));
                      })()}
                    </div>
                    <div className="flex gap-4 mt-1.5 text-[10px] text-slate-500">
                      {[
                        { label: 'Protein', color: 'bg-indigo-500' },
                        { label: 'Carbs', color: 'bg-sky-500' },
                        { label: 'Fat', color: 'bg-amber-500' },
                      ].map(({ label, color }) => (
                        <span key={label} className="flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full ${color}`} />
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Health tip */}
                  {scanResult.healthTip && (
                    <div className="bg-[#fafafa] border border-zinc-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                      <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-indigo-900 mb-0.5">Nutrition Insight</p>
                        {scanResult.healthTip}
                      </div>
                    </div>
                  )}

                  {/* Meal Type */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">
                      Assign to Meal:
                    </label>
                    <div className="flex gap-2">
                      {MEAL_TYPES.map((m) => (
                        <button
                          key={m}
                          onClick={() => setMealType(m)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize transition-all border ${
                            mealType === m
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                              : 'bg-white border-zinc-200 text-slate-700 hover:bg-[#fafafa]'
                          }`}
                        >
                          {m === 'breakfast' ? '🌅' : m === 'lunch' ? '☀️' : m === 'dinner' ? '🌙' : '🍎'} {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Log button */}
                  {logged ? (
                    <div className="flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-indigo-50 border border-indigo-300 text-indigo-700 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5" />
                      Logged to Nutrition Tracker!
                      <Link
                        href="/dashboard/nutrition"
                        className="ml-2 flex items-center gap-1 text-indigo-600 underline text-xs"
                      >
                        View Tracker <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>
                  ) : (
                    <button
                      onClick={handleLogMeal}
                      disabled={logging}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-600 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-indigo-500/30 hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60"
                    >
                      {logging ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Logging Meal...</>
                      ) : (
                        <><Zap className="w-4 h-4" /> Log This Meal to Tracker</>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Info + Demo Samples */}
          <div className="xl:col-span-2 space-y-5">

            {/* How It Works */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 rounded-3xl p-5 text-white border border-indigo-500/20">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                  <Info className="w-4 h-4 text-indigo-400" />
                </div>
                <p className="font-bold text-sm">How It Works</p>
              </div>
              <div className="space-y-3.5">
                {[
                  { step: '01', title: 'Upload Photo', desc: 'Take a pic or drag & drop any food image', icon: Camera },
                  { step: '02', title: 'Smart Analysis', desc: 'Detects dish, portions & macros', icon: Sparkles },
                  { step: '03', title: 'Review Macros', desc: 'See protein, carbs, fat, fiber breakdown', icon: TrendingUp },
                  { step: '04', title: 'Log to Tracker', desc: 'One-tap save to your daily nutrition log', icon: Apple },
                ].map(({ step, title, desc, icon: Icon }) => (
                  <div key={step} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-3.5 h-3.5 text-indigo-400" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white">
                        <span className="text-indigo-400 mr-1">{step}</span>
                        {title}
                      </p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Demo Samples */}
            <div className="bg-white border border-zinc-200/90 rounded-3xl overflow-hidden shadow-xs">
              <div className="px-5 py-4 border-b border-slate-100">
                <p className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-indigo-600" />
                  Quick Demo Meals
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Click any dish to see the scanner in action</p>
              </div>
              <div className="p-3 space-y-2">
                {DEMO_SAMPLES.map((sample) => (
                  <button
                    key={sample.name}
                    onClick={() => handleDemoSample(sample)}
                    disabled={scanning}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl border border-zinc-200/90 hover:border-indigo-500/50 bg-[#fafafa]/70 hover:bg-indigo-50/40 text-left transition-all group disabled:opacity-60"
                  >
                    <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-slate-200">
                      <img
                        src={sample.img}
                        alt={sample.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-700 transition-colors">
                        {sample.emoji} {sample.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded-md">
                          {sample.calories} kcal
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold">
                          · {sample.tags[0]}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 shrink-0 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes scanpulse {
          0% { transform: translateY(-60px); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(250px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
