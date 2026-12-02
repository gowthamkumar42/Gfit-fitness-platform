'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect, ReactNode } from 'react';
import toast from 'react-hot-toast';

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  // Global WebSocket Connection for Real-Time Event Stream
  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5000/ws';
    let ws: WebSocket | null = null;

    try {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('⚡ [WebSockets] Connected to GFit Realtime Gateway Server!');
        const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
        if (token && ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'AUTH', token }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'WORKOUT_NOTIFICATION') {
            toast.success(`Workout logged: ${data.payload.workoutName} (~${data.payload.caloriesBurned} kcal)`, {
              icon: '🔥',
              duration: 4000,
            });
          }
        } catch {
          // Non-JSON message
        }
      };

      ws.onerror = () => {};
    } catch {
      // WS connection fallback
    }

    return () => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
