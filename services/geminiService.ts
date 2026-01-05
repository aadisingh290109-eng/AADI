import { GoogleGenAI, Type } from "@google/genai";
import { DetectedObject, ChatMessage } from "../types";

// Helper to get client instance
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in process.env.API_KEY");
  }
  return new GoogleGenAI({ apiKey });
};

// 1. Fast Detection (Low Latency) using gemini-2.5-flash-lite
// Note: Flash-lite is optimized for speed/cost. We ask for a JSON list.
export const fastDetectObjects = async (base64Image: string): Promise<DetectedObject[]> => {
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest', // gemini-2.5-flash-lite
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: "Identify the main objects in this image. Return a JSON list with 'label' and 'confidence' (0-1). Keep it brief." }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text) as DetectedObject[];
  } catch (error) {
    console.error("Fast detect error:", error);
    return [];
  }
};

// 2. Precision Detection with Bounding Boxes using gemini-3-flash-preview
// Better for spatial reasoning than lite.
export const precisionDetectObjects = async (base64Image: string): Promise<DetectedObject[]> => {
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: "Detect all objects. Return JSON with label, confidence, and box_2d [ymin, xmin, ymax, xmax] (normalized 0-1)." }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
              box_2d: {
                type: Type.ARRAY,
                items: { type: Type.NUMBER },
                description: "ymin, xmin, ymax, xmax"
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text) as DetectedObject[];
  } catch (error) {
    console.error("Precision detect error:", error);
    return [];
  }
};

// 3. Deep Analysis with Thinking Mode using gemini-3-pro-preview
export const analyzeSceneThinking = async (base64Image: string, prompt: string): Promise<string> => {
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: prompt || "Analyze this scene in extreme detail. What is happening? What are the implications?" }
        ]
      },
      config: {
        thinkingConfig: { thinkingBudget: 32768 }, // Max thinking budget
      }
    });

    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Thinking analysis error:", error);
    return "Error during deep analysis. Please check your API key.";
  }
};

// 4. Chat Bot (Gemini Pro)
export const sendMessageToChat = async (history: ChatMessage[], newMessage: string, imageContext?: string): Promise<string> => {
  try {
    const ai = getClient();
    
    // Construct history for context (simplified for single-turn or simple context appended)
    // We will use gemini-3-pro-preview for high quality chat
    
    const parts: any[] = [{ text: newMessage }];
    if (imageContext) {
      parts.unshift({ inlineData: { mimeType: 'image/jpeg', data: imageContext } });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: parts
      },
      config: {
        systemInstruction: "You are a helpful AI assistant integrated into a video analysis app. Answer questions about the video feed or general topics clearly and concisely."
      }
    });

    return response.text || "";
  } catch (error) {
    console.error("Chat error:", error);
    return "I'm having trouble connecting right now.";
  }
};
