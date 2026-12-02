'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { startVideoCall } from '@/components/VideoCallManager';
import {
  UserCheck, Users, Send, Video, Loader2, User, Target, Scale
} from 'lucide-react';

interface ClientAssignment {
  trainerClientId: string;
  billingCycle: string;
  client: {
    id: string;
    name: string;
    email: string;
    fitnessProfile?: {
      goal?: string;
      weight?: number;
      targetWeight?: number;
      height?: number;
    };
  };
  lastMessage?: {
    content: string;
    createdAt: string;
  } | null;
}

interface DirectMsg {
  id?: string;
  senderId: string;
  content: string;
  createdAt?: string;
}

export default function TrainerPortalPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState<ClientAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ClientAssignment | null>(null);
  const [messages, setMessages] = useState<DirectMsg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/api/trainers/clients')
      .then(({ data }) => {
        const list = data.clients || [];
        setClients(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch(() => toast.error('Failed to load clients.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected?.trainerClientId) {
      setMessages([]);
      return;
    }
    api.get(`/api/trainers/messages/${selected.trainerClientId}`)
      .then(({ data }) => setMessages(data.messages || []))
      .catch(() => {});
  }, [selected?.trainerClientId]);

  useEffect(() => {
    const onDirectMessage = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      if (!payload?.message) return;

      if (payload.trainerClientId === selected?.trainerClientId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id && m.id === payload.message.id)) return prev;
          return [...prev, payload.message];
        });
      }

      setClients((prev) =>
        prev.map((c) =>
          c.trainerClientId === payload.trainerClientId
            ? { ...c, lastMessage: payload.message }
            : c
        )
      );
    };

    window.addEventListener('gfit:direct-message', onDirectMessage);
    return () => window.removeEventListener('gfit:direct-message', onDirectMessage);
  }, [selected?.trainerClientId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending || !selected?.trainerClientId) return;
    setSending(true);
    try {
      const { data } = await api.post(`/api/trainers/messages/${selected.trainerClientId}`, {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-zinc-200/80 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-indigo-600" /> Trainer Client Hub
          </h1>
          <p className="text-xs text-indigo-700 font-semibold mt-0.5">
            Chat 1-on-1 and start live video calls with your assigned clients
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold flex items-center gap-2">
          <Users className="w-4 h-4" /> {clients.length} Active {clients.length === 1 ? 'Client' : 'Clients'}
        </span>
      </div>

      {clients.length === 0 ? (
        <div className="card bg-white border-zinc-200 rounded-3xl p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto">
            <Users className="w-7 h-7 text-indigo-600" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">No Clients Assigned Yet</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            When a GFit member hires you from the Personal Trainers page, they will appear here automatically for chat and video calls.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-14rem)]">
          {/* Left: Clients List */}
          <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-3xl p-3 space-y-2 overflow-y-auto">
            {clients.map((item) => {
              const active = selected?.trainerClientId === item.trainerClientId;
              return (
                <button
                  key={item.trainerClientId}
                  onClick={() => setSelected(item)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                    active
                      ? 'bg-indigo-50 border-indigo-300 shadow-xs'
                      : 'bg-white border-slate-100 hover:bg-[#fafafa]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {item.client.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-slate-900 truncate">{item.client.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.lastMessage?.content || item.client.email}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Client Chat + Video Call */}
          {selected && (
            <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-3xl flex flex-col overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
                    {selected.client.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{selected.client.name}</h3>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      {selected.client.fitnessProfile?.goal && (
                        <span className="flex items-center gap-1">
                          <Target className="w-3 h-3 text-indigo-600" />
                          {selected.client.fitnessProfile.goal.replace(/_/g, ' ')}
                        </span>
                      )}
                      {selected.client.fitnessProfile?.weight && (
                        <span className="flex items-center gap-1">
                          <Scale className="w-3 h-3 text-indigo-600" />
                          {selected.client.fitnessProfile.weight} kg
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => startVideoCall(selected.client.id, selected.client.name)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-colors"
                >
                  <Video className="w-4 h-4" /> Start Video Call
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fafafa]/50">
                {messages.map((msg, i) => {
                  const isMe = msg.senderId === user?.id;
                  return (
                    <div key={msg.id || i} className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isMe ? 'bg-indigo-600 text-white' : 'bg-white border border-zinc-200 text-slate-600'
                      }`}>
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                        isMe
                          ? 'bg-indigo-600 text-white font-medium'
                          : 'bg-white border border-zinc-200 text-slate-800'
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div className="p-3 border-t border-slate-100 flex gap-2">
                <input
                  type="text"
                  className="input flex-1 bg-[#fafafa] border-zinc-200 text-slate-900 rounded-xl py-2.5 text-sm"
                  placeholder={`Reply to ${selected.client.name}...`}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
                  disabled={sending}
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || sending}
                  className="btn-primary px-4 rounded-xl flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
