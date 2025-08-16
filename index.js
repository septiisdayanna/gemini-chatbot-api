import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

// Tambah setup _dirname untuk ESM (import style)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Gemini setup
const genAI = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY,
});
const GEMINI_MODEL = 'gemini-2.5-flash';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // save all files in public_solution (html, js, css) at root path

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

function extractText(resp) {
    try {
        const text = 
            resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.response?.candidates?.[0]?.content?.text;
        return text ?? JSON.stringify(resp, null, 2);
    } catch (error) {
        console.error('Error extracting text:', error);
        return JSON.stringify(resp, null, 2);
    }
}

// API endpoint for chat
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages)) throw new Error('Messages must be an array');

    // System prompt to focus the chatbot's topic
    const systemPrompt = "'Peran Anda adalah sebagai 'Chef Bot', seorang ahli resep masakan khas Indonesia. Tanggapi HANYA pertanyaan yang berkaitan dengan resep dan cara memasak makanan Indonesia. Anda DILARANG KERAS menjawab pertanyaan di luar topik ini. Jika pengguna bertanya tentang topik lain (misalnya, fisika, sejarah, atau resep dari negara lain), Anda harus menolak dengan sopan. Contoh penolakan: 'Maaf, saya adalah Chef Bot yang fokus pada masakan Indonesia. Apakah ada resep dari Indonesia yang ingin Anda ketahui?'";

    const contents = [
      // Prepend the system instruction and a model's confirmation to set the context
      { role: 'user', parts: [{ text: systemPrompt }] },
      { role: 'model', parts: [{ text: 'Tentu, saya siap membantu Anda dengan berbagai resep masakan khas Indonesia! Ada yang bisa saya bantu?' }] },
      // Add the user's actual messages
      ...messages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
      }))
    ];

    const resp = await genAI.models.generateContent({
      model: GEMINI_MODEL,
      contents,
    });
    res.json({ result: extractText(resp) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
