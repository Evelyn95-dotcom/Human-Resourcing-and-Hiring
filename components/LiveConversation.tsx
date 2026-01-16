
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { decode, encode, decodeAudioData, createPcmBlob, blobToBase64 } from '../utils/audio-utils';

const LiveConversation: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [transcriptions, setTranscriptions] = useState<{ role: string; text: string }[]>([]);
  const [isCameraOn, setIsCameraOn] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const currentInputTransRef = useRef('');
  const currentOutputTransRef = useRef('');

  const stopConversation = useCallback(() => {
    setIsActive(false);
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (frameIntervalRef.current) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    activeSourcesRef.current.forEach(source => source.stop());
    activeSourcesRef.current.clear();
  }, []);

  const startConversation = async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: isCameraOn 
      });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            console.log('Interview session opened');
            setIsActive(true);
            
            const source = audioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              if (!isActive && !sessionRef.current) return;
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current!.destination);

            if (isCameraOn && videoRef.current && canvasRef.current) {
              const ctx = canvasRef.current.getContext('2d');
              frameIntervalRef.current = window.setInterval(() => {
                if (videoRef.current && canvasRef.current && ctx) {
                   canvasRef.current.width = videoRef.current.videoWidth;
                   canvasRef.current.height = videoRef.current.videoHeight;
                   ctx.drawImage(videoRef.current, 0, 0);
                   canvasRef.current.toBlob(async (blob) => {
                      if (blob) {
                        const base64Data = await blobToBase64(blob);
                        sessionPromise.then(s => s.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } }));
                      }
                   }, 'image/jpeg', 0.6);
                }
              }, 1000);
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                outputAudioContextRef.current,
                24000,
                1
              );
              const source = outputAudioContextRef.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputAudioContextRef.current.destination);
              
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              
              activeSourcesRef.current.add(source);
              source.onended = () => activeSourcesRef.current.delete(source);
            }

            if (message.serverContent?.interrupted) {
              activeSourcesRef.current.forEach(s => s.stop());
              activeSourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }

            if (message.serverContent?.inputTranscription) {
              currentInputTransRef.current += message.serverContent.inputTranscription.text;
            }
            if (message.serverContent?.outputTranscription) {
              currentOutputTransRef.current += message.serverContent.outputTranscription.text;
            }
            if (message.serverContent?.turnComplete) {
              setTranscriptions(prev => [
                ...prev,
                { role: 'Candidate', text: currentInputTransRef.current },
                { role: 'AI Recruiter', text: currentOutputTransRef.current }
              ]);
              currentInputTransRef.current = '';
              currentOutputTransRef.current = '';
            }
          },
          onerror: (e) => console.error('Interview Error:', e),
          onclose: () => {
            console.log('Interview session closed');
            setIsActive(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } }
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: 'You are a professional Human Resources Recruiter conducting a screening interview. Your tone is polite, professional, and observant. Ask relevant questions about experience, cultural fit, and skills. Use the camera to gauge confidence and presentation.'
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error('Failed to start interview session:', err);
    }
  };

  useEffect(() => {
    return () => stopConversation();
  }, [stopConversation]);

  useEffect(() => {
    if (isCameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [isCameraOn]);

  return (
    <div className="p-8 max-w-4xl mx-auto h-full flex flex-col">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold">AI Interview Simulation</h2>
          <p className="text-slate-400">Evaluate candidates with real-time conversational intelligence.</p>
        </div>
        <div className="flex space-x-3">
           <button 
            onClick={() => setIsCameraOn(!isCameraOn)}
            disabled={isActive}
            className={`p-3 rounded-full border transition-all ${isCameraOn ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-500/20' : 'bg-slate-800 border-slate-700 opacity-50'}`}
            title="Enable Video Proctoring"
          >
            {isCameraOn ? '📹 Proctoring On' : '📽️ Proctoring Off'}
          </button>
          <button
            onClick={isActive ? stopConversation : startConversation}
            className={`px-8 py-3 rounded-xl font-bold transition-all ${
              isActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20'
            }`}
          >
            {isActive ? 'End Interview' : 'Begin Interview'}
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
        <div className="flex-1 glass rounded-3xl p-6 overflow-y-auto relative bg-slate-900/40">
           {isActive && isCameraOn && (
             <div className="absolute top-4 right-4 w-48 aspect-video rounded-xl overflow-hidden border-2 border-blue-500/50 shadow-lg z-20">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
             </div>
           )}

           {transcriptions.length === 0 && !isActive && (
             <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                   <span className="text-4xl">👔</span>
                </div>
                <p className="text-lg">Candidate Interviewer Ready...</p>
             </div>
           )}

           <div className="space-y-4">
             {transcriptions.map((t, i) => (
               <div key={i} className={`flex ${t.role === 'Candidate' ? 'justify-end' : 'justify-start'}`}>
                 <div className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                   t.role === 'Candidate' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
                 }`}>
                   <p className="text-[10px] uppercase font-bold tracking-widest mb-1 opacity-50">{t.role}</p>
                   <p>{t.text || '...'}</p>
                 </div>
               </div>
             ))}
           </div>
        </div>
        
        {isActive && (
          <div className="h-20 glass rounded-2xl flex items-center justify-center space-x-2">
            {[...Array(32)].map((_, i) => (
              <div 
                key={i} 
                className="w-1 bg-emerald-400 rounded-full transition-all duration-100"
                style={{ height: `${20 + Math.random() * 60}%`, opacity: 0.4 + Math.random() * 0.6 }}
              ></div>
            ))}
            <span className="px-4 text-xs font-bold text-emerald-400 animate-pulse uppercase tracking-widest ml-4">Live Audio Analysis</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveConversation;
