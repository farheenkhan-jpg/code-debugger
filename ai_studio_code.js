// You would need to install these packages:
// npm install express @google/genai cors dotenv

import express from 'express';
import { GoogleGenAI } from '@google/genai';
import cors from 'cors';
import 'dotenv/config'; // Loads .env file for local development

const app = express();
const port = 3001; // A port for your backend server

// IMPORTANT: Configure CORS to allow your frontend to talk to this backend
app.use(cors({
  origin: 'http://localhost:3000' // Or your deployed frontend URL
}));

app.use(express.json()); // To parse JSON bodies from frontend requests

// Initialize the Gemini Client here, on the server, using the environment variable
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// This is your new API endpoint that the frontend will call
app.post('/api/analyze', async (req, res) => {
  try {
    // Get the data from the frontend's request
    const { code, language, personality } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Code is required' });
    }

    // Now, your backend securely calls the Gemini API
    // This is the same logic that was in your geminiService.ts file
    const model = 'gemini-2.5-pro'; // Or whichever model you need
    
    // You would move your prompt-building logic here
    const prompt = `Analyze this ${language} code with a ${personality} personality: ${code}...`; // A simplified version of your prompt

    // We're just showing one function, but you'd create an endpoint for each Gemini call
    const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        // ... include your config with responseSchema, etc.
    });

    // Send the result from Gemini back to the frontend
    res.json(JSON.parse(response.text));

  } catch (error) {
    console.error('Error calling Gemini API:', error);
    res.status(500).json({ error: 'Failed to communicate with the AI service.' });
  }
});

app.listen(port, () => {
  console.log(`Backend server listening on http://localhost:${port}`);
});