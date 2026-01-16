
import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { VideoStatus } from '../types';

const CreativeStudio: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [video, setVideo] = useState<VideoStatus | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [mode, setMode] = useState<'video' | 'image'>('video');

  const generateImage = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setImage(null);
    setVideo(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: `A professional corporate recruitment graphic for: ${prompt}` }] },
        config: { imageConfig: { aspectRatio: '1:1' } }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setImage(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (err) {
      console.error('Image gen failed:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateVideo = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setVideo({ id: 'temp', status: 'pending', prompt });
    setImage(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: `A recruitment video showing: ${prompt}. Professional lighting, modern office vibes.`,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await (ai as any).operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        const blob = await response.blob();
        const videoUrl = URL.createObjectURL(blob);
        setVideo({ id: 'final', status: 'completed', url: videoUrl, prompt });
      }
    } catch (err) {
      console.error('Video gen failed:', err);
      setVideo(prev => prev ? { ...prev, status: 'failed' } : null);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto h-full flex flex-col">
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold">Employer Branding Studio</h2>
          <p className="text-slate-400">Generate stunning recruitment marketing assets.</p>
        </div>
        <div className="flex bg-slate-900 p-1 rounded-xl">
          <button 
            onClick={() => setMode('video')}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${mode === 'video' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
          >
            Video
          </button>
          <button 
            onClick={() => setMode('image')}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${mode === 'image' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
          >
            Graphic
          </button>
        </div>
      </header>

      <div className="flex-1 glass rounded-3xl p-8 flex flex-col items-center justify-center overflow-hidden mb-8 relative border-indigo-500/20">
        {!isGenerating && !video && !image && (
          <div className="text-center space-y-4">
            <div className="w-24 h-24 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto border border-slate-700">
               <span className="text-5xl">{mode === 'video' ? '📽️' : '🎨'}</span>
            </div>
            <p className="text-xl text-slate-500 italic">"A high-tech office in Tokyo with engineers collaborating..."</p>
          </div>
        )}

        {isGenerating && (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mx-auto"></div>
            <p className="text-xl font-bold animate-pulse text-indigo-400">Generating Employer Asset...</p>
          </div>
        )}

        {video?.status === 'completed' && video.url && (
          <video src={video.url} controls autoPlay loop className="max-h-[90%] rounded-2xl border-2 border-slate-800" />
        )}

        {image && (
          <img src={image} alt="Branding Asset" className="max-h-[90%] rounded-2xl border-2 border-slate-800 shadow-2xl" />
        )}
      </div>

      <div className="glass rounded-3xl p-6 flex items-center space-x-4">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={`Describe the ${mode} for your job ad...`}
          className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl px-6 py-4 focus:ring-2 focus:ring-indigo-500 transition-all text-slate-100 outline-none"
        />
        <button
          onClick={mode === 'video' ? generateVideo : generateImage}
          disabled={!prompt.trim() || isGenerating}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-10 py-4 rounded-2xl font-bold transition-all shadow-lg"
        >
          Generate Asset
        </button>
      </div>
    </div>
  );
};

export default CreativeStudio;
