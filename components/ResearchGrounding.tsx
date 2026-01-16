
import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { ChatMessage, GroundingSource } from '../types';

const ResearchGrounding: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSearching) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsSearching(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      let location = { latitude: 37.7749, longitude: -122.4194 };
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      } catch (e) {
        console.warn('Geolocation failed');
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Act as a senior HR market analyst. Answer the following request with data-backed insights: ${input}`,
        config: {
          tools: [{ googleSearch: {} }, { googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: location
            }
          }
        }
      });

      const sources: GroundingSource[] = [];
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      
      chunks.forEach((chunk: any) => {
        if (chunk.web) {
          sources.push({ title: chunk.web.title, uri: chunk.web.uri });
        } else if (chunk.maps) {
          sources.push({ title: chunk.maps.title, uri: chunk.maps.uri });
        }
      });

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text || 'Unable to retrieve market data.',
        sources: sources.filter((v, i, a) => a.findIndex(t => t.uri === v.uri) === i)
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error('Market Research failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto h-full flex flex-col">
      <header className="mb-8">
        <h2 className="text-3xl font-bold">Talent Market Research</h2>
        <p className="text-slate-400">Competitive salary analysis and local talent mapping.</p>
      </header>

      <div className="flex-1 glass rounded-3xl p-6 overflow-y-auto mb-6 flex flex-col space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50">
            <span className="text-6xl mb-4">📈</span>
            <p className="text-xl">Ask about salary benchmarks, remote work trends, or local hiring laws.</p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] p-5 rounded-3xl ${
              m.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
            }`}>
              <p className="whitespace-pre-wrap">{m.text}</p>
              
              {m.sources && m.sources.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-700">
                  <p className="text-xs font-bold uppercase tracking-wider mb-2 text-slate-400">Benchmarking Sources:</p>
                  <div className="flex flex-wrap gap-2">
                    {m.sources.map((s, idx) => (
                      <a 
                        key={idx} 
                        href={s.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs bg-slate-900 hover:bg-slate-700 px-3 py-1.5 rounded-full text-indigo-400 border border-slate-700 transition-colors"
                      >
                        {s.title || 'Market Report'}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {isSearching && (
          <div className="flex items-center space-x-2 text-indigo-400">
             <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
             <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
             <span className="text-sm font-medium italic ml-2">Crawling recruitment data...</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSearch} className="flex space-x-4 sticky bottom-0 bg-slate-950 py-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Average salary for React Developers in Austin, TX?"
          className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-100"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSearching}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-8 py-4 rounded-2xl font-bold transition-all"
        >
          Analyze
        </button>
      </form>
    </div>
  );
};

export default ResearchGrounding;
