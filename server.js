// TruthLens Backend Server
// This keeps your Gemini API key PRIVATE

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config(); // Load .env file

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve your HTML from a 'public' folder

// IMPORTANT: Your API key is stored in .env file (NOT in code!)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.error('ERROR: GEMINI_API_KEY not found in .env file!');
  process.exit(1);
}

// API Route - Frontend calls this (no key exposed!)
app.post('/api/analyze', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const prompt = `You are a news credibility analyzer. Analyze the following text and respond ONLY with valid JSON (no markdown, no code blocks).

Return this exact structure:
{
  "score": <number 0-10>,
  "label": "<string like 'Highly Reliable' or 'Misleading'>",
  "claims": [<strings of main claims found>],
  "issues": [<strings of potential credibility issues>],
  "explanation": "<string explaining the score>",
  "doubleCheck": [<strings of things to verify>]
}

Text to analyze:
${text}`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      }
    );

    const rawText = response.data.candidates[0].content.parts[0].text;
    const result = JSON.parse(rawText);

    res.json(result);

  } catch (error) {
    console.error(
      'Gemini API Error:',
      error.response?.data || error.message
    );

    res.status(500).json({
      error: 'Analysis failed',
      message: error.response?.data?.error?.message || error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

app.listen(PORT, () => {
  console.log(`✅ TruthLens server running on http://localhost:${PORT}`);
  console.log('Your Gemini API key is safely stored in .env');
});