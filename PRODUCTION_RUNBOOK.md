# SearchPulse AI — Production Deployment & Launch Runbook

## 1. Required & Optional Environment Variables (Vercel / Server)

Configure these variables in **Vercel Project Settings -> Environment Variables**:

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | **Yes** | Powers the 5-agent audit swarm, Apex Co-Pilot, and Groq baseline visibility probes. |
| `SESSION_SECRET` | **Yes** | Signs organization/project authentication cookies (use a random 32+ character string). |
| `OPENAI_API_KEY` | Optional | Enables live `gpt-4o-mini` brand citation checks in `/api/v1/visibility`. |
| `PERPLEXITY_API_KEY` | Optional | Enables live `sonar` web-grounded citation checks in `/api/v1/visibility`. |
| `GEMINI_API_KEY` | Optional | Enables live `gemini-2.5-flash` citation checks in `/api/v1/visibility`. |
| `NEXT_PUBLIC_API_URL` | Optional | Leave blank for same-origin Vercel API routes, or set custom backend URL. |

## 2. Pre-Deploy Local Verification

```bash
cd frontend
npm run build
node scripts/smoke-test.mjs