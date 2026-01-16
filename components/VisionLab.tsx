
import React, { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';

const VisionLab: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async () => {
    if (!selectedImage) return;
    setIsAnalyzing(true);
    setAnalysis('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const base64Data = selectedImage.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType: 'image/jpeg' } },
            { text: 'You are an HR document specialist. Analyze this resume or candidate document. Extract key skills, work experience duration, education history, and provide a summary of candidate fit for a general software role. If this is not a resume, identify what kind of document it is.' }
          ]
        },
        config: {
          thinkingConfig: { thinkingBudget: 1500 }
        }
      });

      setAnalysis(response.text || 'No analysis available.');
    } catch (err) {
      console.error('Vision analysis failed:', err);
      setAnalysis('Error: Failed to analyze document.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto h-full flex flex-col">
      <header className="mb-8">
        <h2 className="text-3xl font-bold">Resume & Document Lab</h2>
        <p className="text-slate-400">Extract intelligence from candidate applications and IDs.</p>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 overflow-hidden">
        <div className="flex flex-col space-y-6">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className={`flex-1 glass rounded-3xl border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer overflow-hidden ${
              selectedImage ? 'border-blue-500/50' : 'border-slate-800 hover:border-slate-700'
            }`}
          >
            {selectedImage ? (
              <img src={selectedImage} alt="Preview" className="w-full h-full object-contain" />
            ) : (
              <div className="text-center p-8">
                <span className="text-5xl block mb-4">📄</span>
                <p className="text-lg font-bold mb-2">Upload Resume / ID</p>
                <p className="text-slate-500 text-sm">Upload a screenshot or photo of the document</p>
              </div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleImageUpload} 
            />
          </div>
          
          <button
            onClick={analyzeImage}
            disabled={!selectedImage || isAnalyzing}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 py-4 rounded-2xl font-bold text-lg transition-all shadow-lg shadow-indigo-500/20"
          >
            {isAnalyzing ? 'Parsing Document...' : 'Analyze Talent Profile'}
          </button>
        </div>

        <div className="glass rounded-3xl p-8 overflow-y-auto bg-slate-900/40 relative">
          <h3 className="text-lg font-bold mb-6 flex items-center border-b border-slate-800 pb-4">
            <span className="mr-2">🔍</span> Candidate Insights
          </h3>
          
          {!analysis && !isAnalyzing && (
            <div className="h-full flex flex-col items-center justify-center text-slate-600">
               <span className="text-4xl mb-4">📋</span>
               <p>Select a candidate document to begin extraction.</p>
            </div>
          )}

          {isAnalyzing && (
            <div className="space-y-4 animate-pulse">
               <div className="h-4 bg-slate-800 rounded w-3/4"></div>
               <div className="h-4 bg-slate-800 rounded w-full"></div>
               <div className="h-4 bg-slate-800 rounded w-5/6"></div>
               <div className="h-4 bg-slate-800 rounded w-4/5"></div>
            </div>
          )}

          <div className="prose prose-invert max-w-none text-slate-300 whitespace-pre-wrap leading-relaxed">
            {analysis}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisionLab;
