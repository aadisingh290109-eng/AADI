export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface DetectedObject {
  label: string;
  confidence: number;
  box_2d?: number[]; // ymin, xmin, ymax, xmax
  description?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isThinking?: boolean;
  timestamp: number;
}

export enum AnalysisMode {
  FAST_DETECT = 'FAST_DETECT', // gemini-2.5-flash-lite
  PRECISION_DETECT = 'PRECISION_DETECT', // gemini-3-flash-preview
  DEEP_ANALYSIS = 'DEEP_ANALYSIS', // gemini-3-pro-preview (Thinking)
}
