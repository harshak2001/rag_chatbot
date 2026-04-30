<div align="center">

<img src="https://img.shields.io/badge/Next.js-16.2-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js"/>
<img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"/>
<img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
<img src="https://img.shields.io/badge/Groq-LLaMA_3.3_70B-F55036?style=for-the-badge&logo=meta&logoColor=white" alt="Groq"/>
<img src="https://img.shields.io/badge/Neon-PostgreSQL-00E699?style=for-the-badge&logo=postgresql&logoColor=black" alt="NeonDB"/>
<img src="https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black" alt="Drizzle ORM"/>

<br/><br/>

# 🤖 RAG Chatbot

### _Chat with your documents and the web — powered by state-of-the-art LLMs and vector search_

[Features](#-features) · [Architecture](#-architecture) · [Tech Stack](#-tech-stack) · [Getting Started](#-getting-started) · [Project Structure](#-project-structure) · [How It Works](#-how-it-works) · [Environment Variables](#-environment-variables)

</div>

---

## ✨ Features

| Category | Capability |
|---|---|
| 📄 **Document Ingestion** | Upload PDFs and have them instantly parsed, chunked, embedded, and stored |
| 🌐 **Web Page Indexing** | Paste any URL — the bot fetches, extracts, and indexes the page automatically |
| 🧠 **RAG Pipeline** | Hybrid retrieval with broad + focused sub-queries for summaries and fine-grained Q&A |
| 💬 **Streaming Chat** | Token-by-token streaming via Vercel AI SDK with animated indicators |
| 🔁 **Model Fallback Chain** | Auto-rotates across Llama 3.3 70B → Llama 4 Scout 17B → Llama 3.1 8B on quota exhaustion |
| ⏱ **Rate-limit UX** | Live countdown banner with auto-unlock when quota resets |
| 🔒 **Auth** | Full authentication and route protection with Clerk |
| 🎨 **Polished UI** | Framer Motion animations, dark ambient glow, responsive design, and accessible components |
| 📥 **Conversation Export** | Download full chat history as Markdown in one click |
| ♻️ **Stop & Retry** | Mid-stream cancellation, clean state pruning, and one-click retry on errors |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Browser  (Next.js Client)                         │
│                                                                             │
│   ┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────┐   │
│   │    Upload Page      │   │     Chat Page       │   │  Landing Page   │   │ 
│   │    (PDF / URL)      │   │     (useChat)       │   │  (Clerk Auth)   │   │
│   └──────────┬──────────┘   └─────────┬───────────┘   └─────────────────┘   │
└──────────────┼────────────────────────┼─────────────────────────────────────┘
               │  Server Actions        │  Streaming Response
               ▼                        ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            Next.js  Server                                  │
│                                                                             │
│   ┌───────────────────────────────────────────────────────────────┐         │
│   │                    /api/chat   (Route Handler)                │         │
│   │                                                               │         │
│   │   1. Parse incoming UIMessages                                │         │
│   │   2. Tool: searchKnowledgeBase                                │         │
│   │   3. Tool: fetchAndIndexUrl  ─────────────────────────────┐   │         │
│   │   4. streamText (Groq)  with model fallback chain         │   │         │
│   └───────────────────────────────────────────────────────────┼───┘         │
│                                                               │             │
│   ┌───────────────────────────────────────────────────────────▼──────┐      │
│   │                /actions/upload.ts   (Server Actions)             │      │
│   │   ├── processPdfFile()   pdf-parse  →  chunk  →  embed           │      │
│   │   └── processUrl()       cheerio   →  chunk  →  embed            │      │
│   └───────────────────────────────────────┬──────────────────────────┘      │
└───────────────────────────────────────────┼─────────────────────────────────┘
                                            │
              ┌─────────────────────────────┼───────────────────────┐
              ▼                             ▼                       ▼
┌──────────────────────┐   ┌────────────────────────────┐   ┌────────────────────┐
│   HuggingFace  API   │   │  Neon Serverless Postgres  │   │  Groq  Inference   │
│                      │   │                            │   │                    │
│  BAAI/bge-small      │   │  pgvector  (HNSW index)    │   │  LLaMA 3.3  70B    │
│  en-v1.5             │   │  1536-dim  embeddings      │   │  LLaMA 4 Scout 17B │
│  1536-dim  vectors   │   │  cosine similarity search  │   │  LLaMA 3.1  8B     │
└──────────────────────┘   └────────────────────────────┘   └────────────────────┘
```

---

## 🛠 Tech Stack

### Core Framework

| Technology | Version | Role |
|---|---|---|
| **Next.js** | 16.2 | Full-stack React framework (App Router) |
| **React** | 19 | UI runtime |
| **TypeScript** | 5 | Type safety across the whole codebase |

### AI & RAG Pipeline

| Technology | Role |
|---|---|
| **Vercel AI SDK** (`ai`, `@ai-sdk/react`) | Streaming chat, tool calling, UI message protocol |
| **Groq** (`@ai-sdk/groq`) | Ultra-fast LLaMA inference — free tier with model fallback |
| **HuggingFace Inference** | `BAAI/bge-small-en-v1.5` — 1536-dim sentence embeddings |
| **LangChain Text Splitters** | Recursive character splitting (800 char chunks, 120 overlap) |
| **Zod** | Tool input schema validation |

### Database & Vector Search

| Technology | Role |
|---|---|
| **Neon Serverless Postgres** | Serverless PostgreSQL with pgvector extension |
| **pgvector** | HNSW index for cosine similarity search |
| **Drizzle ORM** | Type-safe query builder + schema migrations |

### Document Processing

| Technology | Role |
|---|---|
| **pdf-parse** | PDF text extraction (worker mode for Next.js compatibility) |
| **Cheerio** | HTML parsing and content extraction for web pages |

### Authentication & UI

| Technology | Role |
|---|---|
| **Clerk** | Authentication, user management, route middleware |
| **Tailwind CSS v4** | Utility-first styling |
| **shadcn/ui** + **Radix UI** | Accessible headless component primitives |
| **Framer Motion** | Fluid animations (message entrance, streaming dots, banners) |
| **Lucide React** | Icon library |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 22
- A [Groq](https://console.groq.com/) account (free tier works)
- A [Neon](https://neon.tech/) serverless Postgres database with pgvector enabled
- A [HuggingFace](https://huggingface.co/settings/tokens) API token
- A [Clerk](https://clerk.com/) application

### 1 · Clone & Install

```bash
git clone https://github.com/your-username/rag-chatbot.git
cd rag-chatbot/chatbot
npm install
```

### 2 · Configure Environment Variables

Create a `.env.local` file in the `chatbot/` directory:

```env
# ─── Database ────────────────────────────────────────────────────
NEON_DATABASE_URL=postgresql://user:pass@host/dbname

# ─── Embeddings ──────────────────────────────────────────────────
HUGGINGFACE_API_KEY=hf_xxxxxxxxxxxxxxxxxxxx

# ─── LLM Inference ───────────────────────────────────────────────
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx

# ─── Authentication ──────────────────────────────────────────────
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxxxxxxxxx
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

### 3 · Enable pgvector & Run Migrations

```bash
# Enable the pgvector extension in your Neon database (run once)
# In your Neon SQL editor:
# CREATE EXTENSION IF NOT EXISTS vector;

# Push the schema
npx drizzle-kit push
```

### 4 · Start Development Server

```bash
npm run dev
# → http://localhost:3000
```

---

## 📁 Project Structure

```
chatbot/
├── migrations/                     # Drizzle-generated SQL migrations
├── public/                         # Static assets
├── src/
│   ├── middleware.ts               # Clerk auth middleware (route protection)
│   │
│   ├── actions/
│   │   └── upload.ts               # Server Actions: processPdfFile, processUrl
│   │
│   ├── app/
│   │   ├── layout.tsx              # Root layout (Clerk provider, fonts)
│   │   ├── page.tsx                # Landing page
│   │   ├── globals.css
│   │   ├── api/
│   │   │   └── chat/
│   │   │       └── route.ts        # POST /api/chat — streaming, tools, fallback chain
│   │   ├── chat/
│   │   │   └── page.tsx            # Main chat UI
│   │   └── upload/
│   │       └── page.tsx            # PDF / URL upload UI
│   │
│   ├── components/
│   │   ├── navigation.tsx          # Top nav with auth buttons
│   │   ├── chat/                   # Chat-specific UI primitives
│   │   │   ├── conversation.tsx    # Scrollable message container + download
│   │   │   ├── message.tsx         # Message bubble, actions, timestamps
│   │   │   ├── prompt-input.tsx    # Textarea, toolbar, submit button
│   │   │   ├── shimmer.tsx         # Animated shimmer (thinking state)
│   │   │   ├── suggestion.tsx      # Starter suggestion chips
│   │   │   └── ...                 # 40+ additional chat primitives
│   │   └── ui/                     # shadcn/ui primitive components (50+ files)
│   │
│   ├── hooks/
│   │   └── use-mobile.ts           # Responsive breakpoint hook
│   │
│   └── lib/
│       ├── utils.ts                # cn() class merging utility
│       ├── db/
│       │   ├── config.ts           # Drizzle + Neon connection setup
│       │   └── schema.ts           # documents table (id, content, embedding, metadata)
│       └── rag/
│           ├── chunking.ts         # RecursiveCharacterTextSplitter config
│           ├── embeddings.ts       # HuggingFace BGE embeddings + L2 normalization
│           └── search.ts           # Vector similarity search (cosine, HNSW, fan-out)
│
├── drizzle.config.ts               # Drizzle Kit configuration
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## 🔬 How It Works

### Document Ingestion Pipeline

```
PDF File / URL
      │
      ▼
Text Extraction (pdf-parse / cheerio)
      │
      ▼
Recursive Chunking
  chunk_size=800 chars, overlap=120 chars
      │
      ▼
Batch Embedding via HuggingFace
  BAAI/bge-small-en-v1.5 → 1536-dim vectors
  L2-normalized for consistent cosine similarity
      │
      ▼
Bulk Insert into Neon Postgres (pgvector)
      │
      ▼
ANALYZE + readback verification
  (ensures HNSW index is flushed and data is immediately searchable)
```

### Query & Retrieval Flow

```
User Message
      │
      ▼
LLM decides to call searchKnowledgeBase()
      │
      ├── Broad query? (summary / overview / "all")
      │     └── Fan out into 3 focused sub-queries
      │           limit=20 chunks, no similarity threshold
      │
      └── Specific query?
            limit=12 chunks, threshold=0.28 cosine similarity
      │
      ▼
pgvector HNSW cosine search
  <=> operator with cosineDistance
      │
      ▼
Deduplicated, ranked results injected into LLM context
      │
      ▼
Streamed answer with inline citations
```

### Model Fallback Chain

The API route ships with zero-downtime model rotation across Groq's free-tier quota:

```
Request
  │
  └─► Llama 3.3 70B (versatile)
           │ rate-limited? ─────►  Llama 4 Scout 17B (16e-instruct)
                                        │ rate-limited? ────────► Llama 3.1 8B (instant)
                                                                       │ rate-limited?
                                                                       └─► 429 + countdown UI
```

Each model has an independent daily token quota. When all three models are exhausted the UI shows a live countdown banner that auto-unlocks the input field when the quota resets.

---

## 🔑 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NEON_DATABASE_URL` | ✅ | Neon Postgres connection string |
| `GROQ_API_KEY` | ✅ | Groq cloud API key |
| `HUGGINGFACE_API_KEY` | ✅ | HuggingFace inference API token |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | Clerk publishable key |
| `CLERK_SECRET_KEY` | ✅ | Clerk secret key |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | ✅ | Sign-in redirect path |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | ✅ | Sign-up redirect path |

---

## 🧩 Key Design Decisions

### Why Groq?
Groq's inference hardware (LPUs) delivers sub-second time-to-first-token even on 70B models, making the streaming UX feel instant. The free tier with multi-model fallback means zero infrastructure cost during prototyping.

### Why BAAI/bge-small-en-v1.5?
BGE (BAAI General Embedding) consistently tops MTEB English retrieval benchmarks at a fraction of the cost of commercial embedding APIs. The model is served via HuggingFace Inference so no GPU hardware is required.

### Why Neon + pgvector instead of a dedicated vector DB?
Neon's serverless branching and pgvector's HNSW index give production-grade vector search inside a standard Postgres database — no additional service, no additional bill, and transactional consistency for free.

### Why Drizzle ORM?
Drizzle generates fully type-safe query builders that mirror raw SQL. Schema changes are tracked as plain `.sql` migration files — human-readable, version-controlled, and reviewable in pull requests.

---

## 🎨 UI Highlights

- **Ambient glow background** — radial violet gradient floating below the chat card
- **Framer Motion entrance animations** — messages slide in with a spring curve `[0.22, 1, 0.36, 1]`
- **Live streaming indicator** — three-dot pulsing animation during token generation
- **Status pill** — real-time Ready / Thinking / Streaming / Error states in the header
- **Rate-limit banner** — amber card with a live `mm:ss` countdown timer
- **Character counter** — turns red when approaching the 2 000-character limit
- **Keyboard shortcut hint** — `Ctrl+Enter` hint visible on desktop
- **Sources-found pill** — violet badge showing how many knowledge-base chunks were retrieved
- **Word count** — displayed beneath each assistant message after streaming completes

---

## 🗺 Roadmap

- [ ] Persistent conversation history (per-user, Neon-backed)
- [ ] Multi-file upload with per-document namespacing
- [ ] Hybrid BM25 + vector search (reciprocal rank fusion)
- [ ] Citation rendering with exact source passages highlighted
- [ ] Admin dashboard: knowledge base management and chunk explorer
- [ ] Docker Compose setup for local-only / air-gapped deployment

---

## 📄 License

MIT © 2026

---

<div align="center">

Built with ❤️ using Next.js · Vercel AI SDK · Groq · pgvector · shadcn/ui

</div>

