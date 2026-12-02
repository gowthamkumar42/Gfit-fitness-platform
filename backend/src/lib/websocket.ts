import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';

export interface WSMessage {
  type:
    | 'PING'
    | 'PONG'
    | 'AUTH'
    | 'CHAT_MESSAGE'
    | 'DIRECT_MESSAGE'
    | 'AI_STREAM_CHUNK'
    | 'WORKOUT_NOTIFICATION'
    | 'STREAK_ALERT'
    | 'CALL_OFFER'
    | 'CALL_ANSWER'
    | 'CALL_ICE_CANDIDATE'
    | 'CALL_END'
    | 'CALL_REJECT';
  payload?: any;
  token?: string;
  timestamp?: number;
}

let wss: WebSocketServer | null = null;
const connectedClients = new Set<WebSocket>();
const userSockets = new Map<string, Set<WebSocket>>();
const socketToUser = new Map<WebSocket, string>();

function attachUserSocket(ws: WebSocket, token: string): void {
  try {
    const secret = process.env.JWT_SECRET || 'secret';
    const decoded = jwt.verify(token, secret) as { id?: string };
    if (!decoded?.id) return;

    // Detach previous user mapping if any
    const prevUserId = socketToUser.get(ws);
    if (prevUserId && prevUserId !== decoded.id) {
      userSockets.get(prevUserId)?.delete(ws);
    }

    socketToUser.set(ws, decoded.id);
    if (!userSockets.has(decoded.id)) {
      userSockets.set(decoded.id, new Set());
    }
    userSockets.get(decoded.id)!.add(ws);
  } catch {
    // Invalid or expired token; keep socket unauthenticated
  }
}

function detachSocket(ws: WebSocket): void {
  connectedClients.delete(ws);
  const userId = socketToUser.get(ws);
  if (userId) {
    const set = userSockets.get(userId);
    if (set) {
      set.delete(ws);
      if (set.size === 0) userSockets.delete(userId);
    }
    socketToUser.delete(ws);
  }
}

export const initWebSocketServer = (server: HTTPServer): WebSocketServer => {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req) => {
    connectedClients.add(ws);

    // Try cookie-based auth if present
    const cookieHeader = req.headers.cookie || '';
    const cookieMatch = cookieHeader.match(/(?:^|;\s*)accessToken=([^;]+)/);
    if (cookieMatch?.[1]) {
      attachUserSocket(ws, decodeURIComponent(cookieMatch[1]));
    }

    console.log(`🔌 [WebSocket Server] Client connected from ${req.socket.remoteAddress}. Total active: ${connectedClients.size}`);

    // Send Welcome Handshake
    ws.send(JSON.stringify({
      type: 'WELCOME',
      payload: { message: 'Connected to GFit Real-Time WebSocket Server 🚀', clientsCount: connectedClients.size },
      timestamp: Date.now()
    }));

    ws.on('message', (data: string) => {
      try {
        const msg: WSMessage = JSON.parse(data.toString());
        if (msg.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        } else if (msg.type === 'AUTH' && (msg.token || msg.payload?.token)) {
          attachUserSocket(ws, msg.token || msg.payload.token);
        } else if (
          msg.type === 'CALL_OFFER' ||
          msg.type === 'CALL_ANSWER' ||
          msg.type === 'CALL_ICE_CANDIDATE' ||
          msg.type === 'CALL_END' ||
          msg.type === 'CALL_REJECT'
        ) {
          const fromUserId = socketToUser.get(ws);
          const targetUserId = msg.payload?.targetUserId;
          if (fromUserId && targetUserId) {
            const targets = userSockets.get(String(targetUserId));
            const out = JSON.stringify({
              type: msg.type,
              payload: { ...msg.payload, fromUserId },
              timestamp: Date.now(),
            });
            targets?.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) client.send(out);
            });
          }
        }
      } catch {
        // Raw text ping
      }
    });

    ws.on('close', () => {
      detachSocket(ws);
      console.log(`🔌 [WebSocket Server] Client disconnected. Active remaining: ${connectedClients.size}`);
    });

    ws.on('error', (err) => {
      console.error('❌ [WebSocket Server] Error:', err.message);
      detachSocket(ws);
    });
  });

  console.log('⚡ [WebSocket Server] Initialized on path /ws');
  return wss;
};

// Broadcast event notification scoped to payload.userId when present
export const broadcastRealtimeEvent = (type: WSMessage['type'], payload: any): void => {
  const message = JSON.stringify({ type, payload, timestamp: Date.now() });
  const targetUserId = payload?.userId ? String(payload.userId) : null;

  const targets = targetUserId
    ? userSockets.get(targetUserId) ?? new Set<WebSocket>()
    : connectedClients;

  targets.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
};
