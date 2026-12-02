import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '2mb' }));

  app.post('/api/steering-brief', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Using built-in deterministic synthesis.',
        });
        return;
      }

      const { portfolioSummary, workPackages, language } = req.body;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const langLabel = language === 'it' ? 'Italian (Italiano)' : 'English';

      const prompt = `You are a Senior Managing Partner & Infrastructure PMO Director advising a European Railway, Energy, and Digital Transformation Steering Committee.
Generate an executive, mathematically grounded Weekly Steering-Committee Executive Brief in ${langLabel} based strictly on the following live Earned Value Management (EVM) portfolio telemetry:

PORTFOLIO AGGREGATE METRICS:
${JSON.stringify(portfolioSummary, null, 2)}

WORK-PACKAGES BREAKDOWN:
${JSON.stringify(workPackages, null, 2)}

Structure your response strictly according to the JSON schema:
1. headline: Pyramid-principle top-line executive synthesis (1-2 crisp sentences stating overall RAG posture, portfolio CPI/SPI, EAC variance vs BAC, and blended gross margin).
2. healthSummary: Detailed paragraph analyzing cost variance (CV), schedule variance (SV), utilization pressure, and margin erosion drivers across the corridor and grid work-packages.
3. criticalPackages: Top 3 Red/Amber (or lowest CPI/SPI) work-packages with exact CPI, SPI, EAC gap (€), and technical/commercial root cause analysis.
4. mitigationPlan: 3 concrete, actionable recovery interventions with owner role, deadline (e.g., "W+2 / 15 Days"), action description, and quantified financial impact (€).
5. escalationTalkingPoints: 3 pragmatic commercial & contractual talking points for the Business Manager to use with the Client Steering Committee (e.g., variation orders, track-possession windows, indexation/rate card adjustments).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              healthSummary: { type: Type.STRING },
              criticalPackages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    rag: { type: Type.STRING },
                    metricsLine: { type: Type.STRING },
                    rootCause: { type: Type.STRING },
                  },
                  required: ['name', 'rag', 'metricsLine', 'rootCause'],
                },
              },
              mitigationPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    action: { type: Type.STRING },
                    owner: { type: Type.STRING },
                    deadline: { type: Type.STRING },
                    financialImpactEur: { type: Type.STRING },
                  },
                  required: ['action', 'owner', 'deadline', 'financialImpactEur'],
                },
              },
              escalationTalkingPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'headline',
              'healthSummary',
              'criticalPackages',
              'mitigationPlan',
              'escalationTalkingPoints',
            ],
          },
        },
      });

      const text = (response.text ?? '{}').trim();
      const parsed = JSON.parse(text);
      res.json({ brief: parsed, source: 'gemini-live' });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to generate brief via Gemini API';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RailPulse PMO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
