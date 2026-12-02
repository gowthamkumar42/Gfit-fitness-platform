'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useAgentStream } from '@/hooks/useAgentStream';
import api from '@/lib/api';
import {
  Sparkles, Send, Bot, Loader2, AlertCircle, RotateCcw, User
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

// ─── MARKDOWN RENDERER ────────────────────────────────────────────────────────
function SimpleMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        if (line.startsWith('## ')) {
          return <h2 key={i} className="text-base font-bold text-slate-900 mt-3 mb-1">{line.slice(3)}</h2>;
        }
        if (line.startsWith('# ')) {
          return <h1 key={i} className="text-lg font-extrabold text-slate-900 mt-4 mb-2">{line.slice(2)}</h1>;
        }
        if (line.startsWith('**') && line.endsWith('**')) {
          return <p key={i} className="font-bold text-slate-900">{line.slice(2, -2)}</p>;
        }
        if (line.startsWith('• ') || line.startsWith('- ')) {
          return (
            <li key={i} className="flex items-start gap-2 text-slate-700 text-sm">
              <span className="text-indigo-600 mt-0.5 shrink-0">•</span>
              <span>{line.slice(2)}</span>
            </li>
          );
        }
        if (/^\d+\./.test(line)) {
          return <li key={i} className="text-slate-700 text-sm ml-4 list-decimal">{line.replace(/^\d+\.\s*/, '')}</li>;
        }
        if (line.trim() === '') return <div key={i} className="h-1.5" />;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="text-slate-700 text-sm leading-relaxed">
            {parts.map((part, j) =>
              part.startsWith('**') ? (
                <strong key={j} className="text-slate-900 font-semibold">{part.slice(2, -2)}</strong>
              ) : part
            )}
          </p>
        );
      })}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function AICoachPage() {
  const { send, response, isStreaming, error, reset } = useAgentStream(API_BASE);

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [prompt, setPrompt] = useState('');
  const pendingCommitRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load persisted chat history on mount
  useEffect(() => {
    api.get('/api/agent/history')
      .then(({ data }) => {
        if (Array.isArray(data?.messages)) {
          setMessages(
            data.messages.map((m: any) => ({
              role: m.role === 'user' ? 'user' : 'assistant',
              content: m.content,
            }))
          );
        }
      })
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }, []);

  // Commit streamed response into messages list once streaming finishes
  useEffect(() => {
    if (isStreaming) {
      pendingCommitRef.current = true;
    } else if (pendingCommitRef.current && response) {
      pendingCommitRef.current = false;
      setMessages((prev) => [...prev, { role: 'assistant', content: response }]);
      reset();
    }
  }, [isStreaming, response, reset]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, response, isStreaming]);

  const askCoach = async (text: string) => {
    const p = text.trim();
    if (!p || isStreaming) return;
    setMessages((prev) => [...prev, { role: 'user', content: p }]);
    setPrompt('');
    await send(p);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await askCoach(prompt);
  };

  const handleReset = async () => {
    setMessages([]);
    setPrompt('');
    pendingCommitRef.current = false;
    reset();
    await api.delete('/api/agent/history').catch(() => {});
  };

  const suggestions = [
    'What workout should I do today based on my goals?',
    'Create a high-protein meal plan for muscle gain',
    'How many calories should I eat for fat loss?',
    'Analyze my recent workout consistency',
  ];

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-8rem)] space-y-4">
      {/* ── HEADER ── */}
      <div className="card bg-white border-zinc-200/90 flex items-center gap-4 py-4 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
          <Bot className="w-6 h-6 text-indigo-600" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="font-extrabold text-lg text-slate-900">GFit AI Coach</h1>
            <span className="badge-emerald text-xs flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-600" /> Personalized
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Tailored workout plans, nutrition guidance & progress insights
          </p>
        </div>
        {(messages.length > 0 || response || error) && (
          <button
            onClick={handleReset}
            className="w-9 h-9 rounded-xl bg-slate-100 border border-zinc-200 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
            title="Clear chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── CHAT AREA ── */}
      <div className="flex-1 overflow-auto space-y-4 pr-1 scrollbar-none">
        {loadingHistory ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          </div>
        ) : messages.length === 0 && !response && !isStreaming && !error ? (
          <div className="text-center py-10">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-8 h-8 text-indigo-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Ask Anything About Your Fitness</h2>
            <p className="text-slate-500 text-sm mb-8 max-w-md mx-auto">
              Get instant, personalized answers based on your fitness profile, goals, and recent activity.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => askCoach(s)}
                  className="p-3.5 rounded-2xl bg-white border border-zinc-200 hover:border-indigo-500/60 hover:bg-[#fafafa] text-left text-sm text-slate-700 hover:text-slate-900 transition-all shadow-xs"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Persisted Conversation Messages */}
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              msg.role === 'user'
                ? 'bg-indigo-100 border border-indigo-300'
                : 'bg-indigo-50 border border-indigo-200'
            }`}>
              {msg.role === 'user'
                ? <User className="w-4 h-4 text-indigo-700" />
                : <Bot className="w-4 h-4 text-indigo-600" />
              }
            </div>
            <div className={`${
              msg.role === 'user'
                ? 'max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed bg-indigo-600 text-white shadow-xs font-medium'
                : 'flex-1 bg-white border border-zinc-200/90 rounded-2xl px-5 py-4 shadow-xs'
            }`}>
              {msg.role === 'user' ? msg.content : <SimpleMarkdown text={msg.content} />}
            </div>
          </div>
        ))}

        {/* Thinking State (clean, non-technical) */}
        {isStreaming && !response && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="bg-white border border-zinc-200/90 rounded-2xl px-4 py-3 shadow-xs flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Preparing your personalized answer...</span>
            </div>
          </div>
        )}

        {/* Live Streaming Assistant Response */}
        {response && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="flex-1 bg-white border border-zinc-200/90 rounded-2xl px-5 py-4 shadow-xs">
              <SimpleMarkdown text={response} />
              {isStreaming && (
                <span className="inline-block w-2 h-4 bg-indigo-600 animate-pulse ml-0.5 align-middle" />
              )}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-sm text-rose-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── INPUT ── */}
      <form onSubmit={handleSend} className="flex gap-3 pt-1">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about workouts, diet, calories, or recovery..."
          disabled={isStreaming}
          className="input flex-1 bg-white border-zinc-200 text-slate-900 rounded-2xl py-3 shadow-xs disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!prompt.trim() || isStreaming}
          className="btn-primary px-5 rounded-2xl flex items-center gap-2 shadow-md shadow-indigo-500/20 disabled:opacity-40"
        >
          {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline">{isStreaming ? 'Thinking...' : 'Ask'}</span>
        </button>
      </form>
    </div>
  );
}
