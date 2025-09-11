import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static("public"));

// health
app.get('/api/ping', (req,res)=>{
  res.json({ mode: process.env.OPENAI_API_KEY ? 'ONLINE' : 'OFFLINE_DEMO' });
});

app.post('/api/chat', async (req,res)=>{
  const message = (req.body?.message||'').toString().slice(0,2000);
  if(!message) return res.status(400).json({ error: 'empty message' });
  // Offline demo reply
  if(!process.env.OPENAI_API_KEY){
    const reply = `**وضع أوفلاين**: هذا رد تجريبي. استقبلت: ${message}`;
    return res.json({ reply });
  }
  try{
    // call OpenAI Chat Completions
    const body = {
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: fs.readFileSync(path.join('server','system-prompt.txt'),'utf8') || 'أنت مساعد.' },
        { role: 'user', content: message }
      ],
      temperature: 0.7
    };
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify(body)
    });
    if(!resp.ok){
      const txt = await resp.text();
      return res.status(502).json({ error: 'upstream error', detail: txt });
    }
    const data = await resp.json();
    const reply = data?.choices?.[0]?.message?.content || 'لا يوجد رد';
    res.json({ reply });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=>console.log(`Server listening on ${PORT}`));
