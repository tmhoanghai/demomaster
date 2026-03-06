import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// API Key Rotation Logic
const keys = [
  process.env.GEMINI_KEY_1,
  process.env.GEMINI_KEY_2,
  process.env.GEMINI_KEY_3,
  process.env.GEMINI_KEY_4,
  process.env.GEMINI_KEY_5,
].filter(Boolean) as string[];

// Fallback to GEMINI_API_KEY if no rotated keys are provided
if (keys.length === 0 && process.env.GEMINI_API_KEY) {
  keys.push(process.env.GEMINI_API_KEY);
}

let currentKeyIndex = 0;

async function getGeminiResponse(message: string, history: any[] = []) {
  const maxRetries = keys.length;
  let attempts = 0;

  while (attempts < maxRetries) {
    const apiKey = keys[currentKeyIndex];
    if (!apiKey) {
      currentKeyIndex = (currentKeyIndex + 1) % keys.length;
      attempts++;
      continue;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          ...history.map(h => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: h.content }],
          })),
          { role: 'user', parts: [{ text: message }] }
        ],
      });

      return response.text;
    } catch (error: any) {
      console.error(`Error with key ${currentKeyIndex}:`, error.message);
      
      // Check for quota/rate limit errors
      const isQuotaError = error.message?.toLowerCase().includes('quota') || 
                           error.message?.toLowerCase().includes('rate limit') ||
                           error.message?.includes('429');

      if (isQuotaError) {
        console.log('Quota exceeded, rotating key...');
        currentKeyIndex = (currentKeyIndex + 1) % keys.length;
        attempts++;
      } else {
        // For other errors, we might still want to retry or just throw
        throw error;
      }
    }
  }

  throw new Error('All Gemini API keys exhausted.');
}

app.post('/api/chat', async (req, res) => {
  const { message, history } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    const reply = await getGeminiResponse(message, history);
    res.json({ reply });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// Vite middleware for development
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  // Serve static files in production
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
