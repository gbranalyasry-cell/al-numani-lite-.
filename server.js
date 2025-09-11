import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

// إعداد __dirname للعمل مع ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
app.use(express.json());

app.post('/api/chat', async (req,res)=>{
  const message = (req.body?.message||'').toString().slice(0,2000);
  if(!message) return res.status(400).json({ error: 'empty message' });

  if(!process.env.OPENAI_API_KEY){
    // offline fallback reply
    const reply = `**وضع أوفلاين**: هذا رد تجريبي. استقبلت: ${message}`;
    return res.json({ reply });
  }

  try{
    // ✅ تعديل هنا: قراءة system-prompt.txt من نفس المجلد
    const systemPrompt = fs.readFileSync(path.join(__dirname, 'system-prompt.txt'), 'utf8');

    const body = {
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ],
      temperature: 0.7
    };

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify(body)
    });

    const data = await r.json();
    const reply = data?.choices?.[0]?.message?.content || 'لا يوجد رد';
    res.json({ reply });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error', detail: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=>console.log(`Server listening on ${PORT}`));
