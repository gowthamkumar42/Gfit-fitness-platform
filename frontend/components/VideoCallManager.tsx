'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { Video, VideoOff, Mic, MicOff, PhoneOff, PhoneIncoming, X } from 'lucide-react';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface CallState {
  status: 'idle' | 'calling' | 'incoming' | 'connected';
  peerId: string;
  peerName: string;
  offer?: RTCSessionDescriptionInit;
}

export function startVideoCall(targetUserId: string, targetName: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('gfit:start-call', { detail: { targetUserId, targetName } })
    );
  }
}

export default function VideoCallManager() {
  const { user } = useAuth();
  const [callState, setCallState] = useState<CallState>({
    status: 'idle',
    peerId: '',
    peerName: '',
  });
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const cleanupCall = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    pendingIceRef.current = [];
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setMicMuted(false);
    setCamOff(false);
    setCallState({ status: 'idle', peerId: '', peerName: '' });
  }, []);

  const sendSignal = useCallback((type: string, payload: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  }, []);

  const createPeerConnection = useCallback(
    (peerId: string) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          sendSignal('CALL_ICE_CANDIDATE', {
            targetUserId: peerId,
            candidate: e.candidate,
          });
        }
      };

      pc.ontrack = (e) => {
        if (remoteVideoRef.current && e.streams[0]) {
          remoteVideoRef.current.srcObject = e.streams[0];
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          cleanupCall();
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [cleanupCall, sendSignal]
  );

  // Connect authenticated WebSocket for direct messages & WebRTC signaling
  useEffect(() => {
    if (!user?.id) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5000/ws';
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        ws.send(JSON.stringify({ type: 'AUTH', token }));
      }
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'DIRECT_MESSAGE') {
          window.dispatchEvent(new CustomEvent('gfit:direct-message', { detail: msg.payload }));
          return;
        }

        if (msg.type === 'CALL_OFFER') {
          const { fromUserId, fromName, offer } = msg.payload || {};
          if (!fromUserId || !offer) return;
          setCallState({
            status: 'incoming',
            peerId: fromUserId,
            peerName: fromName || 'Caller',
            offer,
          });
        } else if (msg.type === 'CALL_ANSWER') {
          const { answer } = msg.payload || {};
          if (pcRef.current && answer) {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
            for (const c of pendingIceRef.current) {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
            pendingIceRef.current = [];
            setCallState((prev) => ({ ...prev, status: 'connected' }));
          }
        } else if (msg.type === 'CALL_ICE_CANDIDATE') {
          const { candidate } = msg.payload || {};
          if (candidate) {
            if (pcRef.current?.remoteDescription) {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
            } else {
              pendingIceRef.current.push(candidate);
            }
          }
        } else if (msg.type === 'CALL_END' || msg.type === 'CALL_REJECT') {
          toast(msg.type === 'CALL_REJECT' ? 'Call declined' : 'Call ended');
          cleanupCall();
        }
      } catch {
        // ignore non-JSON messages
      }
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
      wsRef.current = null;
    };
  }, [user?.id, cleanupCall]);

  // Listen for outgoing call trigger
  useEffect(() => {
    const handleStartCall = async (e: Event) => {
      const { targetUserId, targetName } = (e as CustomEvent).detail || {};
      if (!targetUserId || !user) return;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        setCallState({ status: 'calling', peerId: targetUserId, peerName: targetName });

        setTimeout(() => {
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        }, 50);

        const pc = createPeerConnection(targetUserId);
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        sendSignal('CALL_OFFER', {
          targetUserId,
          fromName: user.name,
          offer,
        });
      } catch {
        toast.error('Camera or microphone permission is required for video calls.');
        cleanupCall();
      }
    };

    window.addEventListener('gfit:start-call', handleStartCall);
    return () => window.removeEventListener('gfit:start-call', handleStartCall);
  }, [user, createPeerConnection, sendSignal, cleanupCall]);

  const acceptIncomingCall = async () => {
    if (!callState.offer || !callState.peerId) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;

      const pc = createPeerConnection(callState.peerId);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(callState.offer));
      for (const c of pendingIceRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      pendingIceRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      sendSignal('CALL_ANSWER', { targetUserId: callState.peerId, answer });
      setCallState((prev) => ({ ...prev, status: 'connected', offer: undefined }));

      setTimeout(() => {
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      }, 50);
    } catch {
      toast.error('Could not access camera/microphone.');
      sendSignal('CALL_REJECT', { targetUserId: callState.peerId });
      cleanupCall();
    }
  };

  const rejectIncomingCall = () => {
    if (callState.peerId) {
      sendSignal('CALL_REJECT', { targetUserId: callState.peerId });
    }
    cleanupCall();
  };

  const endActiveCall = () => {
    if (callState.peerId) {
      sendSignal('CALL_END', { targetUserId: callState.peerId });
    }
    cleanupCall();
  };

  const toggleMic = () => {
    const next = !micMuted;
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !next; });
    setMicMuted(next);
  };

  const toggleCam = () => {
    const next = !camOff;
    localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !next; });
    setCamOff(next);
  };

  if (callState.status === 'idle') return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      {callState.status === 'incoming' ? (
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto animate-pulse">
            <PhoneIncoming className="w-8 h-8 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">Incoming Video Call</h3>
            <p className="text-sm text-indigo-700 font-semibold mt-1">{callState.peerName}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={rejectIncomingCall}
              className="flex-1 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-sm hover:bg-rose-100 flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" /> Decline
            </button>
            <button
              onClick={acceptIncomingCall}
              className="flex-1 py-3 rounded-2xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20"
            >
              <Video className="w-4 h-4" /> Accept
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden max-w-3xl w-full shadow-2xl">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse" />
              <span className="font-bold text-sm">{callState.peerName}</span>
              <span className="text-xs text-slate-400">
                {callState.status === 'calling' ? 'Ringing...' : 'Connected'}
              </span>
            </div>
          </div>

          <div className="relative bg-black aspect-video w-full">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            {callState.status === 'calling' && (
              <div className="absolute inset-0 flex items-center justify-center text-slate-300 text-sm font-medium">
                Calling {callState.peerName}...
              </div>
            )}
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="absolute bottom-4 right-4 w-36 sm:w-44 aspect-video rounded-2xl object-cover border-2 border-slate-700 shadow-lg bg-slate-800"
            />
          </div>

          <div className="p-4 bg-slate-900 flex items-center justify-center gap-4">
            <button
              onClick={toggleMic}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition ${
                micMuted ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
              title={micMuted ? 'Unmute' : 'Mute'}
            >
              {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <button
              onClick={toggleCam}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition ${
                camOff ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
              title={camOff ? 'Turn Camera On' : 'Turn Camera Off'}
            >
              {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </button>
            <button
              onClick={endActiveCall}
              className="px-6 h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2"
            >
              <PhoneOff className="w-5 h-5" /> End Call
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
