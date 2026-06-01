# Buidlr Frontend

Frontend for [Buidlr](https://buidlr.dev) — an AI-powered app builder and agent launchpad.

## Stack

- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS + shadcn/ui
- **Auth:** Privy (@privy-io/react-auth)
- **State:** React Context + useReducer
- **Real-time:** WebSocket for chat streaming + agent logs
- **Language:** TypeScript

## Features

- 💬 Chat-based AI app builder with live streaming
- 📝 In-browser code editor with error detection
- 🖥️ Live preview via Docker containers
- 🤖 AI Agent builder + real-time log dashboard
- 📦 Template gallery (Landing Page, dApp, Portfolio, Dashboard)
- 🏪 Explore gallery — browse, preview, clone published apps
- 🌐 Custom domain management
- 💰 ETH-based credit system
- 🔑 Multi-provider AI key management
- 📱 Responsive (desktop + mobile)

## Pages

- `/` — Landing page
- `/builder` — App builder (chat + code + preview)
- `/agents` — Agent dashboard (list + manage)
- `/agents/create` — Agent builder (chat + code + deploy)
- `/agents/[id]` — Agent detail (live logs, controls, transactions)
- `/explore` — Public app gallery
- `/settings` — API keys, credits, profile, domains
- `/docs` — Documentation

## Setup

```bash
# 1. Clone
git clone https://github.com/your-username/buidlr-fe.git
cd buidlr-fe

# 2. Install dependencies
npm install
# or
pnpm install

# 3. Configure environment
cp .env.example .env.local
# Edit .env.local with your values

# 4. Run dev server
npm run dev

# 5. Build for production
npm run build
```

## Environment Variables

See `.env.example` for all required variables.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API URL |
| `NEXT_PUBLIC_WS_URL` | WebSocket URL |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Privy App ID for auth |
| `NEXT_PUBLIC_TOKEN_ADDRESS` | Token contract address |
| `NEXT_PUBLIC_PREVIEW_DOMAIN` | Preview subdomain |

## Deployment

Deployed on [Vercel](https://vercel.com). Connect your repo and set environment variables in the Vercel dashboard.

## License

MIT
