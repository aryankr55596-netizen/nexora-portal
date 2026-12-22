'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');

// Read .env without requiring an extra package. The real API key stays on the server.
function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index < 0) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}
loadEnv();

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const MAX_BODY = 12 * 1024 * 1024;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const recentRequests = new Map();
function rateLimit(req) {
  const key = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const previous = recentRequests.get(key) || [];
  const recent = previous.filter((time) => now - time < 60_000);
  if (recent.length >= 20) return false;
  recent.push(now);
  recentRequests.set(key, recent);
  return true;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY) {
        reject(new Error('Request is too large. Please use an image smaller than 8 MB.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error('The request data was not valid JSON.')); }
    });
    req.on('error', reject);
  });
}

async function callGemini(parts, systemInstruction) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error('Gemini is not connected yet. Add your GEMINI_API_KEY to the .env file on the server, then restart NEXORA.');
    error.status = 503;
    throw error;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction + "\n\nFORMATTING RULES: Write mathematical equations in clean, readable plain text. Do not use LaTeX delimiters such as $, $$, \\(, \\), \\[ or \\]. Use normal mathematical symbols such as ×, ÷, √, ≥ and ≤. Write fractions using clear forms such as (a+b)/2. Preserve step-by-step explanations and mathematical accuracy. Never display raw LaTeX commands. For powers and exponents, use Unicode superscript characters wherever possible (for example x², x³, 10⁴, 2⁻¹) instead of caret notation such as x^2 or 4^1. Keep mathematical expressions readable for a school student." }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.35, maxOutputTokens: 4096 }
    })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || `Gemini API returned HTTP ${response.status}.`;
    const error = new Error(message);
    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }
  const text = (payload?.candidates?.[0]?.content?.parts || [])
    .map((part) => part.text || '')
    .join('\n')
    .trim();
  if (!text) throw new Error('The AI returned an empty response. Please try again.');
  return text;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      model: GEMINI_MODEL,
      message: process.env.GEMINI_API_KEY ? 'AI key detected on server.' : 'AI is ready for setup; no API key is stored yet.'
    });
  }

  if (req.method === 'POST' && ['/api/ask', '/api/write', '/api/solve-image'].includes(url.pathname)) {
    if (!rateLimit(req)) return sendJson(res, 429, { error: 'Too many requests. Please wait a minute and try again.' });
    try {
      const body = await readJson(req);
      let parts;
      let instruction;

      if (url.pathname === '/api/ask') {
        const question = String(body.question || '').trim();
        const level = String(body.level || 'Class 9').slice(0, 40);
        const subject = String(body.subject || 'General').slice(0, 40);
        if (!question) return sendJson(res, 400, { error: 'Please enter a question first.' });
        if (question.length > 12000) return sendJson(res, 400, { error: 'Please keep the question under 12,000 characters.' });
        instruction = `You are NEXORA AI Tutor, a careful and encouraging educational tutor. The learner selected ${level} and ${subject}. Answer questions from school, senior secondary, JEE Main, JEE Advanced and Olympiad levels when possible; do not reject a question just because it is difficult. Explain concepts clearly, show calculations step by step, define symbols, check arithmetic, and state uncertainty when a question is ambiguous. Never invent a diagram or a fact. Use readable headings and concise examples. Do not simply give an unexplained final answer.`;
        parts = [{ text: `Selected level: ${level}\nSelected subject: ${subject}\n\nQuestion:\n${question}` }];
      } else if (url.pathname === '/api/write') {
        const task = String(body.task || '').trim();
        const content = String(body.content || '').trim();
        if (!task || !content) return sendJson(res, 400, { error: 'Choose a writing task and enter some text.' });
        if (content.length > 12000) return sendJson(res, 400, { error: 'Please keep the text under 12,000 characters.' });
        instruction = 'You are NEXORA Writing Assistant. Follow the requested writing task accurately. Preserve the intended meaning, use age-appropriate language, and do not invent factual details. Return the finished text first, followed by a brief note only when genuinely useful.';
        parts = [{ text: `Task: ${task}\n\nText:\n${content}` }];
      } else {
        const imageData = String(body.imageData || '');
        const mimeType = String(body.mimeType || 'image/jpeg');
        const question = String(body.question || 'Please read and solve the question in this image.').slice(0, 3000);
        if (!imageData || !/^image\/(jpeg|png|webp)$/.test(mimeType)) {
          return sendJson(res, 400, { error: 'Please upload a JPEG, PNG or WebP image.' });
        }
        if (imageData.length > 10 * 1024 * 1024) return sendJson(res, 400, { error: 'The image is too large. Please choose a smaller image.' });
        instruction = 'You are NEXORA Snap & Solve, an educational AI tutor. Carefully inspect the supplied image. First transcribe the visible question as best you can; mention any unclear parts rather than guessing. Then explain the solution step by step at the learner\'s selected level if provided. For mathematics, show equations and calculations using readable plain text and normal mathematical symbols such as ×, ÷, √, ≥ and ≤. Do not use LaTeX formatting or delimiters such as $, $$, \\(, \\), \\[ or \\]. Write fractions clearly, for example (a+b)/2. For science, explain the principles. If the image does not contain a readable question, say so clearly.'; 
        parts = [
          { text: `${question}\n\nPlease analyse this image and teach the solution.` },
          { inlineData: { mimeType, data: imageData } }
        ];
      }

      const answer = await callGemini(parts, instruction);
      return sendJson(res, 200, { answer });
    } catch (error) {
      const status = Number(error.status) || 500;
      return sendJson(res, status, { error: error.message || 'Something went wrong. Please try again.' });
    }
  }

  // Static file server
  const requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const safePath = path.normalize(path.join(PUBLIC, requested));
  if (!safePath.startsWith(PUBLIC + path.sep) && safePath !== path.join(PUBLIC, 'index.html')) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(safePath, (error, data) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Page not found');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(safePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`NEXORA is running at http://localhost:${PORT}`);
  console.log(process.env.GEMINI_API_KEY ? 'Gemini API key detected.' : 'Gemini not configured yet. Add GEMINI_API_KEY to .env when ready.');
});
