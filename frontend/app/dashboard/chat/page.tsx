'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { startVideoCall } from '@/components/VideoCallManager';
import {
  Send, User, UserCheck, Star, ArrowRight, ShieldCheck,
  CheckCircle, X, Check, RefreshCw, Video, Loader2
} from 'lucide-react';

interface DirectMsg {
  id?: string;
  senderId: string;
  content: string;
  createdAt?: string;
}

interface Trainer {
  id: string;
  name: string;
  email: string;
  title: string;
  experience: string;
  rating: number;
  reviewsCount: number;
  feeMonthlyINR: number;
  feeQuarterlyINR: number;
  category: string;
  skills: string[];
  bio: string;
  avatarBg: string;
  verified: boolean;
  welcomeMessage: string;
}

export default function PersonalTrainerPage() {
  const { user } = useAuth();

  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loadingTrainers, setLoadingTrainers] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All Specializations');
  const [bookingTrainer, setBookingTrainer] = useState<Trainer | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'quarterly'>('monthly');
  const [hiring, setHiring] = useState(false);

  const [trainerClientId, setTrainerClientId] = useState<string | null>(null);
  const [hiredTrainer, setHiredTrainer] = useState<Trainer | null>(null);
  const [messages, setMessages] = useState<DirectMsg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchTrainersAndActive = async () => {
    setLoadingTrainers(true);
    try {
      const { data } = await api.get('/api/trainers');
      setTrainers(data.trainers || []);
      if (data.activeAssignment) {
        setTrainerClientId(data.activeAssignment.trainerClientId);
        setHiredTrainer(data.activeAssignment.trainer);
      } else {
        setTrainerClientId(null);
        setHiredTrainer(null);
      }
    } catch {
      toast.error('Failed to load trainers.');
    } finally {
      setLoadingTrainers(false);
    }
  };

  useEffect(() => {
    fetchTrainersAndActive();
  }, []);

  // Load direct messages when active trainerClientId changes
  useEffect(() => {
    if (!trainerClientId) {
      setMessages([]);
      return;
    }
    api.get(`/api/trainers/messages/${trainerClientId}`)
      .then(({ data }) => setMessages(data.messages || []))
      .catch(() => {});
  }, [trainerClientId]);

  // Listen for real-time incoming messages over WebSocket
  useEffect(() => {
    const onDirectMessage = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      if (payload?.trainerClientId === trainerClientId && payload?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id && m.id === payload.message.id)) return prev;
          return [...prev, payload.message];
        });
      }
    };
    window.addEventListener('gfit:direct-message', onDirectMessage);
    return () => window.removeEventListener('gfit:direct-message', onDirectMessage);
  }, [trainerClientId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(trainers.map((t) => t.category)));
    return ['All Specializations', ...unique];
  }, [trainers]);

  const filteredTrainers = useMemo(() => {
    if (selectedCategory === 'All Specializations') return trainers;
    return trainers.filter((t) => t.category === selectedCategory);
  }, [trainers, selectedCategory]);

  const handleConfirmHire = async () => {
    if (!bookingTrainer) return;
    setHiring(true);
    try {
      const { data } = await api.post('/api/trainers/hire', {
        trainerId: bookingTrainer.id,
        billingCycle,
      });
      setTrainerClientId(data.trainerClientId);
      setHiredTrainer(data.trainer);
      setBookingTrainer(null);
      toast.success(`Successfully hired ${data.trainer.name}!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to hire trainer.');
    } finally {
      setHiring(false);
    }
  };

  const handleReleaseTrainer = async () => {
    if (!confirm('Switch trainer? You can hire another coach anytime.')) return;
    try {
      await api.post('/api/trainers/release');
      setHiredTrainer(null);
      setTrainerClientId(null);
      setMessages([]);
    } catch {
      toast.error('Failed to switch trainer.');
    }
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending || !trainerClientId) return;
    setSending(true);
    try {
      const { data } = await api.post(`/api/trainers/messages/${trainerClientId}`, {
        content: text.trim(),
      });
      setMessages((prev) => [...prev, data.message]);
      setInput('');
    } catch {
      toast.error('Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-indigo-600" /> Personal Trainers
          </h1>
          <p className="text-xs text-indigo-700 font-semibold mt-0.5">
            Choose a certified South Indian coach for 1-on-1 real-time chat & video calls
          </p>
        </div>

        {hiredTrainer && (
          <span className="px-3.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            Active Coach: {hiredTrainer.name}
          </span>
        )}
      </div>

      {loadingTrainers ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : hiredTrainer ? (
        /* ── 1-ON-1 DIRECT TRAINER CHAT + VIDEO CALL ROOM ── */
        <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-13rem)] space-y-4">
          <div className="card bg-white border-zinc-200/90 flex flex-wrap items-center justify-between gap-3 p-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${hiredTrainer.avatarBg || 'from-indigo-500 to-indigo-600'} flex items-center justify-center text-white font-extrabold text-base shadow-sm shrink-0`}>
                {hiredTrainer.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-slate-900 text-base leading-snug">{hiredTrainer.name}</h2>
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" title="Online" />
                </div>
                <p className="text-xs text-indigo-700 font-semibold">{hiredTrainer.title} · {hiredTrainer.category}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => startVideoCall(hiredTrainer.id, hiredTrainer.name)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Video className="w-4 h-4" /> Video Call
              </button>
              <button
                onClick={handleReleaseTrainer}
                className="px-3 py-2 rounded-xl bg-slate-100 border border-zinc-200 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Switch
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-auto space-y-4 pr-1 scrollbar-none">
            {messages.map((msg, i) => {
              const isMe = msg.senderId === user?.id;
              return (
                <div key={msg.id || i} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isMe
                      ? 'bg-indigo-100 border border-indigo-300'
                      : `bg-gradient-to-br ${hiredTrainer.avatarBg || 'from-indigo-500 to-indigo-600'} text-white font-bold text-xs`
                  }`}>
                    {isMe ? (
                      <User className="w-4 h-4 text-indigo-700" />
                    ) : (
                      hiredTrainer.name.split(' ').map((n) => n[0]).join('').slice(0, 2)
                    )}
                  </div>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isMe
                      ? 'bg-indigo-600 text-white shadow-xs font-medium'
                      : 'bg-white border border-zinc-200/90 text-slate-800 shadow-xs'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="mt-2">
            <div className="flex gap-3">
              <input
                type="text"
                className="input flex-1 bg-white border-zinc-200 text-slate-900 rounded-2xl py-3 shadow-xs"
                placeholder={`Message ${hiredTrainer.name}...`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
                disabled={sending}
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || sending}
                className="btn-primary px-5 rounded-2xl flex items-center gap-2 shadow-md shadow-indigo-500/20"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ── TRAINER MARKETPLACE (FROM DB) ── */
        <div className="space-y-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-white border-zinc-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 shadow-xs'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredTrainers.map((t) => (
              <div
                key={t.id}
                className="bg-white border border-zinc-200/90 hover:border-indigo-500/40 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 hover:shadow-lg group shadow-xs"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-white font-black text-xl shadow-md shrink-0`}>
                        {t.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-extrabold text-slate-900 text-lg group-hover:text-indigo-700 transition-colors leading-snug">
                            {t.name}
                          </h3>
                          {t.verified && (
                            <span title="GFit Verified Coach">
                              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-indigo-700 font-semibold">{t.title}</p>
                        <div className="flex items-center gap-2.5 mt-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1 font-bold text-amber-500">
                            <Star className="w-3.5 h-3.5 fill-amber-400" /> {t.rating}
                          </span>
                          <span>•</span>
                          <span>{t.reviewsCount} reviews</span>
                          <span>•</span>
                          <span className="text-slate-600 font-medium">{t.experience}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{t.bio}</p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {t.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-lg bg-[#fafafa] border border-zinc-200 text-slate-600 text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xl font-black text-slate-900">₹{t.feeMonthlyINR.toLocaleString('en-IN')}</span>
                    <span className="text-xs text-slate-500 font-medium">/month</span>
                  </div>

                  <button
                    onClick={() => setBookingTrainer(t)}
                    className="btn-primary py-2.5 px-5 text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-md shadow-indigo-500/20"
                  >
                    Hire &amp; Chat <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── BOOKING CONFIRMATION MODAL ── */}
      {bookingTrainer && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Hire Personal Trainer</h3>
                <p className="text-xs text-slate-500">1-on-1 Coaching with {bookingTrainer.name}</p>
              </div>
              <button
                onClick={() => setBookingTrainer(null)}
                className="w-8 h-8 rounded-full bg-slate-100 border border-zinc-200 flex items-center justify-center text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  billingCycle === 'monthly'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-xs'
                    : 'border-zinc-200 bg-[#fafafa] text-slate-600'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider mb-1">Monthly</p>
                <p className="text-lg font-black text-slate-900">₹{bookingTrainer.feeMonthlyINR.toLocaleString('en-IN')}</p>
                <p className="text-[11px] text-slate-500">Billed monthly</p>
              </button>

              <button
                type="button"
                onClick={() => setBillingCycle('quarterly')}
                className={`p-3.5 rounded-2xl border text-left transition-all relative ${
                  billingCycle === 'quarterly'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-xs'
                    : 'border-zinc-200 bg-[#fafafa] text-slate-600'
                }`}
              >
                <span className="absolute -top-2 right-2 text-[9px] font-black bg-indigo-600 text-white px-2 py-0.5 rounded-full uppercase">
                  Save 15%
                </span>
                <p className="text-xs font-bold uppercase tracking-wider mb-1">Quarterly</p>
                <p className="text-lg font-black text-slate-900">₹{bookingTrainer.feeQuarterlyINR.toLocaleString('en-IN')}</p>
                <p className="text-[11px] text-slate-500">3 months plan</p>
              </button>
            </div>

            <div className="bg-[#fafafa] p-4 rounded-2xl border border-zinc-200 space-y-2 text-xs text-slate-700">
              <div className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> Direct 1-on-1 real-time chat</div>
              <div className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> Live 1-on-1 HD video calls</div>
              <div className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> Custom workout &amp; nutrition check-ins</div>
            </div>

            <button
              onClick={handleConfirmHire}
              disabled={hiring}
              className="w-full btn-primary py-3.5 text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20"
            >
              {hiring ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <><CheckCircle className="w-4 h-4" /> Confirm &amp; Start Coaching</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
