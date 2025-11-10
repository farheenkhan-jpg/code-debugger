// Note: We have REMOVED the import for GoogleGenAI
// import { GoogleGenAI, Type } from "@google/genai";
import type { AnalyzeAndFixResponse, Personality } from '../types';

// The backend server URL. For development, this would be localhost.
// In production, it would be the URL where you deployed your backend.
const API_BASE_URL = 'http://localhost:3001';

// We no longer initialize the AI client here.
// const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// This function now calls YOUR backend, not Google's.
export async function analyzeAndFixCode(code: string, language: string, personality: Personality): Promise<AnalyzeAndFixResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      // Send the data in the request body
      body: JSON.stringify({ code, language, personality }),
    });

    if (!response.ok) {
      // Handle errors from your own backend
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to get analysis from backend.');
    }

    const data = await response.json();
    return data as AnalyzeAndFixResponse;

  } catch (error) {
    console.error("Error in analyzeAndFixCode:", error);
    // This error will now be shown to the user in the UI
    throw new Error("Failed to get analysis from AI. Could not connect to the backend service.");
  }
}

// You would create similar fetch-based functions for all your other services
// (explainCodeStream, generateFlowchart, etc.), each calling a
// corresponding endpoint on your new backend.