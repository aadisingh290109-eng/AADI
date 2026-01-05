import React, { useState } from 'react';
import VideoWorkspace from './components/VideoWorkspace';
import ChatInterface from './components/ChatInterface';
import { AnalysisMode, DetectedObject } from './types';
import { BoltIcon, CpuChipIcon, EyeIcon } from '@heroicons/react/24/outline';

function App() {
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>(AnalysisMode.FAST_DETECT);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [detectedObjects, setDetectedObjects] = useState<DetectedObject[]>([]);
  
  // This holds the base64 of the latest analyzed frame to provide context to the chat
  const [chatContextImage, setChatContextImage] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-200 font-sans selection:bg-blue-500/30">
      
      {/* Header */}
      <header className="bg-gray-900/80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-blue-500 to-purple-600 p-2 rounded-lg">
              <EyeIcon className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
              Gemini Vision Tracker
            </h1>
          </div>
          
          {/* Mode Selector */}
          <div className="flex bg-gray-800/50 p-1 rounded-lg border border-gray-700">
            <button
              onClick={() => setAnalysisMode(AnalysisMode.FAST_DETECT)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                analysisMode === AnalysisMode.FAST_DETECT 
                ? 'bg-gray-700 text-white shadow-sm' 
                : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <BoltIcon className="w-4 h-4 text-yellow-500" />
              <span>Fast Scan</span>
            </button>
            <button
              onClick={() => setAnalysisMode(AnalysisMode.PRECISION_DETECT)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                analysisMode === AnalysisMode.PRECISION_DETECT 
                ? 'bg-gray-700 text-white shadow-sm' 
                : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <EyeIcon className="w-4 h-4 text-blue-500" />
              <span>Precision</span>
            </button>
            <button
              onClick={() => setAnalysisMode(AnalysisMode.DEEP_ANALYSIS)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                analysisMode === AnalysisMode.DEEP_ANALYSIS 
                ? 'bg-gray-700 text-white shadow-sm' 
                : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <CpuChipIcon className="w-4 h-4 text-purple-500" />
              <span>Deep Think</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 h-[calc(100vh-4rem)]">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full pb-6">
          
          {/* Left Column: Video Workspace (2/3 width) */}
          <div className="lg:col-span-2 flex flex-col gap-6 h-full">
            <div className="flex-1 min-h-0">
               <VideoWorkspace 
                 analysisMode={analysisMode}
                 onAnalysisResult={setAnalysisResult}
                 onObjectsDetected={setDetectedObjects}
                 isAnalyzing={isAnalyzing}
                 setIsAnalyzing={setIsAnalyzing}
                 selectedImageForChat={setChatContextImage}
               />
            </div>

            {/* Analysis Output Panel (Only visible for Deep Analysis results) */}
            {analysisResult && (
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-purple-400 flex items-center">
                    <CpuChipIcon className="w-5 h-5 mr-2" />
                    Deep Analysis Result
                  </h3>
                  <button 
                    onClick={() => setAnalysisResult(null)}
                    className="text-gray-500 hover:text-white text-sm hover:underline"
                  >
                    Clear
                  </button>
                </div>
                <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                  <p className="whitespace-pre-wrap leading-relaxed">{analysisResult}</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Chat & Object List (1/3 width) */}
          <div className="lg:col-span-1 flex flex-col gap-6 h-full min-h-0">
            
            {/* Object List (Scrollable if many objects) */}
            <div className="bg-gray-900 rounded-xl border border-gray-700 shadow-lg p-4 max-h-48 overflow-y-auto shrink-0">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Detected Objects</h3>
              {detectedObjects.length === 0 ? (
                <p className="text-gray-600 text-sm italic">No objects detected yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {detectedObjects.map((obj, i) => (
                    <div key={i} className="bg-gray-800 p-2 rounded border border-gray-700 flex flex-col">
                      <span className="font-medium text-white text-sm truncate">{obj.label}</span>
                      <span className="text-xs text-gray-500">{(obj.confidence * 100).toFixed(0)}% Conf.</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Chat Interface */}
            <div className="flex-1 min-h-0">
              <ChatInterface currentImageContext={chatContextImage} />
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
