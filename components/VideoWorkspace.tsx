import React, { useRef, useEffect, useState, useCallback } from 'react';
import { AnalysisMode, DetectedObject } from '../types';
import { fastDetectObjects, precisionDetectObjects, analyzeSceneThinking } from '../services/geminiService';
import { VideoCameraIcon, StopIcon, CameraIcon, CpuChipIcon, BoltIcon, EyeIcon } from '@heroicons/react/24/solid';

interface VideoWorkspaceProps {
  onAnalysisResult: (result: string) => void;
  onObjectsDetected: (objects: DetectedObject[]) => void;
  analysisMode: AnalysisMode;
  isAnalyzing: boolean;
  setIsAnalyzing: (v: boolean) => void;
  selectedImageForChat: (base64: string | null) => void;
}

const VideoWorkspace: React.FC<VideoWorkspaceProps> = ({
  onAnalysisResult,
  onObjectsDetected,
  analysisMode,
  isAnalyzing,
  setIsAnalyzing,
  selectedImageForChat
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [detectedObjects, setDetectedObjects] = useState<DetectedObject[]>([]);
  const [isLive, setIsLive] = useState(false);
  const intervalRef = useRef<number | null>(null);

  // Start Camera
  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
      setIsLive(true);
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please check permissions.");
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsLive(false);
    stopTracking();
  };

  // Capture Frame Helper
  const captureFrame = useCallback((): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return null;

    // Match canvas size to video size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Return base64 without prefix for API
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    return dataUrl.split(',')[1];
  }, []);

  // Handle Detection Loop
  const performDetection = useCallback(async () => {
    if (!isLive) return;
    
    const base64 = captureFrame();
    if (!base64) return;

    // Update the image used for chat context whenever we analyze
    selectedImageForChat(base64);

    if (analysisMode === AnalysisMode.FAST_DETECT) {
      const objects = await fastDetectObjects(base64);
      setDetectedObjects(objects);
      onObjectsDetected(objects);
    } else if (analysisMode === AnalysisMode.PRECISION_DETECT) {
      const objects = await precisionDetectObjects(base64);
      setDetectedObjects(objects);
      onObjectsDetected(objects);
    }
  }, [analysisMode, captureFrame, isLive, onObjectsDetected, selectedImageForChat]);

  // Handle "Deep Analysis" (One-off)
  const performDeepAnalysis = async () => {
    const base64 = captureFrame();
    if (!base64) return;
    
    selectedImageForChat(base64);
    setIsAnalyzing(true);
    const result = await analyzeSceneThinking(base64, "Analyze this scene comprehensively. Describe objects, actions, and potential future events.");
    onAnalysisResult(result);
    setIsAnalyzing(false);
  };

  // Start/Stop Tracking Interval
  const startTracking = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    // Interval depends on mode: Fast (500ms), Precision (2000ms)
    const intervalTime = analysisMode === AnalysisMode.FAST_DETECT ? 1000 : 3000;
    
    performDetection(); // Run once immediately
    intervalRef.current = window.setInterval(performDetection, intervalTime);
  };

  const stopTracking = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  // Effect to handle mode switching
  useEffect(() => {
    // If we are tracking, restart interval with new mode timing
    if (intervalRef.current) {
      startTracking();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisMode]);

  // Draw Bounding Boxes Overlay
  useEffect(() => {
    if (!canvasRef.current || !videoRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    // Clear previous drawings (but keep the video frame... actually we need to redraw detections on top of transparent canvas)
    // Wait, the canvas was used to capture frame. Now we use it for overlay.
    // Ideally, we have two canvases or just clear and redraw on top of video if video is visible.
    // For simplicity, let's use an absolute positioned overlay div for boxes or draw on a transparent canvas on top.
    
    // Let's implement drawing on the existing canvas but we need to clear it first to be transparent? 
    // No, usually we want the video visible underneath. 
    // Best approach: Video element is visible. Canvas is absolute on top, transparent.
    
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    detectedObjects.forEach(obj => {
      if (obj.box_2d) {
        const [ymin, xmin, ymax, xmax] = obj.box_2d;
        const width = canvasRef.current!.width;
        const height = canvasRef.current!.height;

        const x = xmin * width;
        const y = ymin * height;
        const w = (xmax - xmin) * width;
        const h = (ymax - ymin) * height;

        // Draw Box
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h);

        // Draw Label
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(x, y - 24, ctx.measureText(obj.label).width + 10, 24);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(`${obj.label} (${Math.round(obj.confidence * 100)}%)`, x + 5, y - 7);
      }
    });

  }, [detectedObjects]);

  return (
    <div className="flex flex-col w-full h-full bg-gray-900 rounded-xl overflow-hidden shadow-2xl border border-gray-700 relative">
      {/* Toolbar */}
      <div className="bg-gray-800 p-4 flex items-center justify-between border-b border-gray-700">
        <div className="flex items-center space-x-4">
          <h2 className="text-xl font-bold text-white tracking-wide">Video Stream</h2>
          {isLive ? (
             <span className="flex items-center text-xs font-semibold text-green-400 bg-green-400/10 px-2 py-1 rounded-full animate-pulse">
               <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span> LIVE
             </span>
          ) : (
            <span className="text-xs font-semibold text-gray-400 bg-gray-700 px-2 py-1 rounded-full">OFFLINE</span>
          )}
        </div>
        
        <div className="flex space-x-2">
          {!isLive ? (
            <button 
              onClick={startCamera}
              className="flex items-center space-x-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg transition-colors"
            >
              <VideoCameraIcon className="w-5 h-5" />
              <span>Start Camera</span>
            </button>
          ) : (
            <>
              {intervalRef.current ? (
                <button 
                  onClick={stopTracking}
                  className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  <StopIcon className="w-5 h-5" />
                  <span>Stop Tracking</span>
                </button>
              ) : (
                <button 
                  onClick={startTracking}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    analysisMode === AnalysisMode.FAST_DETECT 
                      ? 'bg-yellow-500 hover:bg-yellow-600 text-black' 
                      : 'bg-purple-500 hover:bg-purple-600 text-white'
                  }`}
                >
                  {analysisMode === AnalysisMode.FAST_DETECT ? <BoltIcon className="w-5 h-5"/> : <EyeIcon className="w-5 h-5"/>}
                  <span>{analysisMode === AnalysisMode.FAST_DETECT ? 'Start Fast Scan' : 'Start Precision Track'}</span>
                </button>
              )}
              
              <button 
                onClick={performDeepAnalysis}
                disabled={isAnalyzing}
                className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                <CpuChipIcon className="w-5 h-5" />
                <span>Deep Analyze</span>
              </button>

              <button 
                onClick={stopCamera}
                className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <StopIcon className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Video Area */}
      <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden group">
        {!stream && (
          <div className="text-center text-gray-500">
            <VideoCameraIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>Start camera to begin detection</p>
          </div>
        )}
        
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className={`absolute inset-0 w-full h-full object-contain ${!stream ? 'hidden' : ''}`}
        />
        
        {/* Overlay Canvas for Bounding Boxes */}
        <canvas 
          ref={canvasRef}
          className="absolute inset-0 pointer-events-none w-full h-full object-contain"
        />

        {/* Loading Overlay */}
        {isAnalyzing && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-10">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-indigo-300 font-mono animate-pulse">Gemini 3 Pro Thinking...</p>
          </div>
        )}
      </div>

      {/* Stats Bar */}
      {isLive && detectedObjects.length > 0 && (
        <div className="absolute bottom-4 left-4 right-4 bg-black/70 backdrop-blur-md p-3 rounded-lg border border-gray-700/50 flex gap-2 overflow-x-auto">
          {detectedObjects.map((obj, idx) => (
            <div key={idx} className="flex items-center space-x-2 bg-gray-800 px-3 py-1 rounded-full border border-gray-600 shrink-0">
               <div className="w-2 h-2 bg-green-500 rounded-full"></div>
               <span className="text-sm font-medium text-white">{obj.label}</span>
               <span className="text-xs text-gray-400">{Math.round(obj.confidence * 100)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VideoWorkspace;
