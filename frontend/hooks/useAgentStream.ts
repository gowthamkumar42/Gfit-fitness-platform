'use client';

import { useState, useCallback, useRef } from 'react';

export type AgentEventType = 'status' | 'tool_start' | 'tool_end' | 'token' | 'done' | 'error';

export interface AgentToolLog {
  tool: string;
  status: 'running' | 'done' | 'error';
  result?: any;
}

export interface UseAgentStreamReturn {
  send: (prompt: string) => Promise<void>;
  response: string;
  status: string;
  toolLogs: AgentToolLog[];
  isStreaming: boolean;
  error: string | null;
  reset: () => void;
}

export function useAgentStream(apiBaseUrl: string = ''): UseAgentStreamReturn {
  const [response, setResponse] = useState('');
  const [status, setStatus] = useState('');
  const [toolLogs, setToolLogs] = useState<AgentToolLog[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setResponse('');
    setStatus('');
    setToolLogs([]);
    setIsStreaming(false);
    setError(null);
  }, []);

  const send = useCallback(async (prompt: string) => {
    if (!prompt.trim() || isStreaming) return;

    reset();
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`${apiBaseUrl}/api/agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ prompt }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error ?? `HTTP ${res.status}`);
      }

      if (!res.body) throw new Error('ReadableStream not supported.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (!raw || raw === '[DONE]') continue;

          try {
            const { type, data } = JSON.parse(raw) as { type: AgentEventType; data: any };

            switch (type) {
              case 'status':
                setStatus(data);
                break;
              case 'tool_start':
                setToolLogs((prev) => [
                  ...prev.filter((t) => t.tool !== data.tool),
                  { tool: data.tool, status: 'running' },
                ]);
                break;
              case 'tool_end':
                setToolLogs((prev) =>
                  prev.map((t) =>
                    t.tool === data.tool ? { ...t, status: 'done', result: data.result } : t
                  )
                );
                break;
              case 'token':
                setResponse((prev) => prev + data);
                break;
              case 'done':
                setStatus('Done');
                setIsStreaming(false);
                break;
              case 'error':
                setError(data);
                setIsStreaming(false);
                break;
            }
          } catch {
            // skip malformed SSE event
          }
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err.message ?? 'Connection failed.');
      }
    } finally {
      setIsStreaming(false);
    }
  }, [apiBaseUrl, isStreaming, reset]);

  return { send, response, status, toolLogs, isStreaming, error, reset };
}
