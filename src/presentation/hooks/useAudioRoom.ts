import { useEffect, useRef, useState } from 'react';
import io, { Socket } from 'socket.io-client';
import Peer from 'simple-peer';
import { RoomRole } from '@/src/types';

interface PeerConnection {
  peerId: string; // socket.id
  userId?: string; // firebase uid
  peer: Peer.Instance;
  stream?: MediaStream;
  isSpeaking?: boolean;
  hasHandRaised?: boolean;
}

export interface DirectMessage {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  text: string;
  time: string;
}

export function useAudioRoom(roomId: string, userId: string, isMicOn: boolean) {
  const [peers, setPeers] = useState<PeerConnection[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [availableOutputDevices, setAvailableOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(() => localStorage.getItem('selectedAudioDevice') || '');
  const [selectedOutputDeviceId, setSelectedOutputDeviceId] = useState<string>(() => localStorage.getItem('selectedOutputDevice') || '');
  const [micVolume, setMicVolume] = useState<number>(() => Number(localStorage.getItem('micVolume')) || 100);
  const [roomVolume, setRoomVolume] = useState<number>(() => Number(localStorage.getItem('roomVolume')) || 100);
  
  const socketRef = useRef<Socket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processedStreamRef = useRef<MediaStream | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const peersRef = useRef<PeerConnection[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);

  const getDevices = async () => {
    try {
      // Just enumerate devices. Labels will be empty if permission not granted,
      // but it won't throw "Permission denied" or prompt on mount.
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      const audioInputs = devices.filter(device => device.kind === 'audioinput');
      setAvailableDevices(audioInputs);
      
      const audioOutputs = devices.filter(device => device.kind === 'audiooutput');
      setAvailableOutputDevices(audioOutputs);
      
      // If no device selected yet, pick the first one
      if (audioInputs.length > 0 && !selectedDeviceId) {
        const defaultDevice = audioInputs.find(d => d.deviceId === 'default') || audioInputs[0];
        setSelectedDeviceId(defaultDevice.deviceId);
      }

      if (audioOutputs.length > 0 && !selectedOutputDeviceId) {
        const defaultOutput = audioOutputs.find(d => d.deviceId === 'default') || audioOutputs[0];
        setSelectedOutputDeviceId(defaultOutput.deviceId);
      }
    } catch (err) {
      console.error("Error enumerating devices:", err);
    }
  };

  useEffect(() => {
    getDevices();
    navigator.mediaDevices.addEventListener('devicechange', getDevices);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', getDevices);
    };
  }, []);

  useEffect(() => {
    if (selectedDeviceId) {
      localStorage.setItem('selectedAudioDevice', selectedDeviceId);
      if (isMicOn) {
        requestMic(selectedDeviceId);
      }
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    if (selectedOutputDeviceId) {
      localStorage.setItem('selectedOutputDevice', selectedOutputDeviceId);
    }
  }, [selectedOutputDeviceId]);

  useEffect(() => {
    localStorage.setItem('micVolume', micVolume.toString());
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = micVolume / 100;
    }
  }, [micVolume]);

  useEffect(() => {
    localStorage.setItem('roomVolume', roomVolume.toString());
  }, [roomVolume]);

  useEffect(() => {
    socketRef.current = io();

    const startAudio = async () => {
      // Join room immediately (listen-only mode by default)
      socketRef.current?.emit('join-room', roomId, userId);

      // If mic is already on (e.g. from props), request it
      if (isMicOn) {
        await requestMic();
      }

      socketRef.current?.on('user-joined', (data: { socketId: string, userId: string }) => {
        const peer = createPeer(data.socketId, processedStreamRef.current || undefined);
        const peerObj = { peerId: data.socketId, userId: data.userId, peer };
        peersRef.current.push(peerObj);
        setPeers(prev => [...prev, peerObj]);
      });

      socketRef.current?.on('signal', (data: { from: string, signal: any }) => {
        const item = peersRef.current.find(p => p.peerId === data.from);
        if (item) {
          item.peer.signal(data.signal);
        } else {
          const peer = addPeer(data.signal, data.from, processedStreamRef.current || undefined);
          const peerObj = { peerId: data.from, peer };
          peersRef.current.push(peerObj);
          setPeers(prev => [...prev, peerObj]);
        }
      });

      socketRef.current?.on('moderation-event', (data: { targetId: string, action: string, adminId: string }) => {
        if (data.targetId === userId) {
          if (data.action === 'Mute') {
            // Force mute
            if (streamRef.current) {
              streamRef.current.getAudioTracks().forEach(track => track.enabled = false);
            }
          } else if (data.action === 'Unmute') {
            // Force unmute
            if (streamRef.current) {
              streamRef.current.getAudioTracks().forEach(track => track.enabled = true);
            }
          } else if (data.action === 'Ban' || data.action === 'Ban IP' || data.action === 'Ban Permanent' || data.action === 'Kick') {
            // Kick user
            window.location.reload(); // Simple kick
          }
        }
      });

      socketRef.current?.on('direct-message', (data: DirectMessage) => {
        setDirectMessages(prev => {
          // Prevent duplicates if we optimistically added it
          if (prev.some(m => m.id === data.id)) return prev;
          return [...prev, data];
        });
      });

      socketRef.current?.on('toggle-hand', (data: { userId: string, isRaised: boolean }) => {
        setPeers(prev => prev.map(p => p.peerId === data.userId ? { ...p, hasHandRaised: data.isRaised } : p));
      });
    };

    startAudio();

    return () => {
      socketRef.current?.disconnect();
      streamRef.current?.getTracks().forEach(track => track.stop());
      peersRef.current.forEach(p => p.peer.destroy());
      audioContextRef.current?.close();
    };
  }, [roomId, userId]);

  // Update stream when device changes
  useEffect(() => {
    const updateDevice = async () => {
      if (isMicOn && selectedDeviceId) {
        const newStream = await requestMic(selectedDeviceId);
        if (newStream) {
          const streamToSend = processedStreamRef.current || newStream;
          // Replace track for all peers
          peersRef.current.forEach(p => {
            const oldTrack = p.peer.streams[0]?.getAudioTracks()[0];
            const newTrack = streamToSend.getAudioTracks()[0];
            if (oldTrack && newTrack) {
              p.peer.replaceTrack(oldTrack, newTrack, p.peer.streams[0]);
            }
          });
        }
      }
    };
    updateDevice();
  }, [selectedDeviceId]);

  const requestMic = async (deviceId?: string) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("المتصفح لا يدعم الوصول إلى الميكروفون");
      return null;
    }

    try {
      // Clear previous stream if any
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const constraints = { 
        audio: deviceId ? { deviceId: { exact: deviceId } } : true, 
        video: false 
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Process stream for volume control
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      
      const source = audioContextRef.current.createMediaStreamSource(stream);
      const gainNode = audioContextRef.current.createGain();
      gainNode.gain.value = micVolume / 100;
      gainNodeRef.current = gainNode;
      
      const destination = audioContextRef.current.createMediaStreamDestination();
      source.connect(gainNode);
      gainNode.connect(destination);
      
      processedStreamRef.current = destination.stream;
      
      // Set initial state
      stream.getAudioTracks().forEach(track => {
        track.enabled = isMicOn;
      });
      
      setError(null);
      
      // Refresh devices to get labels now that we have permission
      getDevices();
      
      // Update existing peers with the new stream
      peersRef.current.forEach(p => {
        try {
          // Remove old streams if any
          if (p.peer.streams) {
            p.peer.streams.forEach((s: MediaStream) => p.peer.removeStream(s));
          }
          p.peer.addStream(processedStreamRef.current!);
        } catch (e) {
          console.error("Error updating stream in peer:", e);
        }
      });
      
      return stream;
    } catch (err) {
      console.error("Failed to get audio stream:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      
      if (errorMessage.includes('Permission denied') || errorMessage.includes('NotAllowedError')) {
        setError('Permission denied');
      } else {
        setError(errorMessage);
      }
      return null;
    }
  };

  useEffect(() => {
    if (isMicOn && !streamRef.current) {
      requestMic();
    } else if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = isMicOn;
      });
    }
  }, [isMicOn]);

  function createPeer(socketToSignal: string, stream?: MediaStream) {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
    });

    peer.on('signal', signal => {
      socketRef.current?.emit('signal', { to: socketToSignal, signal });
    });

    peer.on('stream', remoteStream => {
      setupVolumeAnalysis(remoteStream, socketToSignal);
      setPeers(prev => prev.map(p => p.peerId === socketToSignal ? { ...p, stream: remoteStream } : p));
    });

    return peer;
  }

  function addPeer(incomingSignal: any, socketToSignal: string, stream?: MediaStream) {
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
    });

    peer.on('signal', signal => {
      socketRef.current?.emit('signal', { to: socketToSignal, signal });
    });

    peer.on('stream', remoteStream => {
      setupVolumeAnalysis(remoteStream, socketToSignal);
      setPeers(prev => prev.map(p => p.peerId === socketToSignal ? { ...p, stream: remoteStream } : p));
    });

    peer.signal(incomingSignal);

    return peer;
  }

  function setupVolumeAnalysis(stream: MediaStream, peerId: string) {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const source = audioContextRef.current.createMediaStreamSource(stream);
    const analyzer = audioContextRef.current.createAnalyser();
    analyzer.fftSize = 512;
    source.connect(analyzer);

    const dataArray = new Uint8Array(analyzer.frequencyBinCount);
    const checkVolume = () => {
      analyzer.getByteFrequencyData(dataArray);
      const volume = dataArray.reduce((a, b) => a + b) / dataArray.length;
      const isSpeaking = volume > 20; // Threshold

      setPeers(prev => prev.map(p => p.peerId === peerId ? { ...p, isSpeaking } : p));
      requestAnimationFrame(checkVolume);
    };
    checkVolume();
  }

  const emitModeration = (targetId: string, action: string, targetName?: string, adminName?: string) => {
    socketRef.current?.emit('moderation-action', {
      roomId,
      targetId,
      action,
      adminId: userId,
      targetName,
      adminName
    });
  };

  const emitChatMessage = (text: string, userName: string, borderColor: string, roomRole?: RoomRole, font?: string, color?: string, nameStyle?: string, isVip?: boolean, subUser?: string, vipFrame?: string, vipBackground?: string) => {
    const now = new Date();
    const time = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
    socketRef.current?.emit('chat-message', {
      roomId,
      userId,
      userName,
      subUser,
      text,
      time,
      borderColor,
      roomRole,
      font,
      color,
      nameStyle,
      isVip,
      vipFrame,
      vipBackground
    });
  };

  const emitDirectMessage = (toId: string, text: string, fromName: string) => {
    const now = new Date();
    const time = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
    const message: DirectMessage = {
      id: Date.now().toString(),
      fromId: userId,
      fromName,
      toId,
      text,
      time
    };
    
    // Optimistically add to local state
    setDirectMessages(prev => [...prev, message]);
    
    socketRef.current?.emit('direct-message', message);
  };

  const emitToggleHand = (isRaised: boolean) => {
    socketRef.current?.emit('toggle-hand', { roomId, userId, isRaised });
  };

  const retryMic = async () => {
    await requestMic();
  };

  return { 
    peers, 
    error, 
    retryMic, 
    emitModeration, 
    emitChatMessage, 
    emitDirectMessage, 
    emitToggleHand, 
    directMessages, 
    socket: socketRef.current,
    availableDevices,
    selectedDeviceId,
    setSelectedDeviceId,
    availableOutputDevices,
    selectedOutputDeviceId,
    setSelectedOutputDeviceId,
    micVolume,
    setMicVolume,
    roomVolume,
    setRoomVolume,
    getDevices
  };
}
