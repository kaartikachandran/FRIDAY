# FRIDAY — Global Technology News Platform & Conversational AI Assistant

FRIDAY is a production-ready, full-stack global technology news platform and intelligent AI companion designed to keep developers, researchers, and tech enthusiasts ahead of developments across Artificial Intelligence, Semiconductors, Cybersecurity, Cloud Infrastructure, Quantum Computing, Software Engineering, and Emerging Technologies.

---

## Key Features & Capabilities

- **High-Density Editorial News Platform:**
  - Real external technology news ingestion from major technology publishers (TechCrunch, The Verge, Ars Technica, Google News Technology, Hacker News).
  - Genuine breaking news banner with verified timestamps and publisher metadata.
  - Transparent dual-ranking views: Top Stories (popularity/recency weighted) and Chronological Latest News.
  - Multi-category navigation (AI & ML, Chips & Hardware, Cybersecurity, Software, Cloud & Infra, Mobile & Web, Quantum, Business) with responsive company discovery pills (NVIDIA, Google, Intel, Apple, OpenAI, Microsoft, AMD, TSMC, etc.).
  - Automatic relevant editorial thumbnail extraction with high-resolution SVG fallback banners.

- **Deep Article Enrichment & Long-Form Intelligence:**
  - Dedicated full-page reading experience (`/pages/article.html?id=...`).
  - Pre-computed 150–250 word Executive Overviews and 400–700 word Deep-Dive Reports for in-depth analysis.
  - Key technical takeaways, market impact indicators, and direct links to original external publishers.

- **Advanced Conversational AI & RAG Engine:**
  - Google Gemini 2.5 Flash conversational intelligence with context awareness.
  - Retrieval-Augmented Generation (RAG) with 768-dimensional vector embeddings and hybrid BM25/keyword scoring over 1,000+ indexed chunked articles.
  - Source-grounded citations with clickable link chips and zero hallucination safeguards.
  - Multi-style AI summarization (Executive, Technical, Why It Matters, Key Takeaways).

- **Restored Original Natural Voice Agent:**
  - Conversational voice interaction using Web Speech API STT and SpeechSynthesis TTS.
  - Original male voice profile calibrated with warm pitch and natural conversational cadence.
  - Zero-dependency browser TTS with backend configuration support for third-party neural audio providers.

- **Full User Authentication & Personalization:**
  - Secure bcrypt password hashing with JWT bearer authentication.
  - User profiles, saved bookmarks, categorized reading histories, and persistent multi-turn chat sessions.

---

## System Architecture

FRIDAY is built as a unified web application optimized for deployment on cloud platforms such as Render, Railway, or Fly.io:

```text
FRIDAY/
├── backend/
│   ├── app/
│   │   ├── api/routes/          # REST API endpoints (health, auth, users, articles, news, ai, chat)
│   │   ├── database/            # SQLAlchemy 2.0 engine, Base models, schema migrations
│   │   ├── models/              # User, NewsArticle, ArticleChunk, SavedArticle, ChatMessage
│   │   ├── schemas/             # Pydantic v2 validation schemas
│   │   ├── services/
│   │   │   ├── ai/              # GeminiProvider, RAG retriever, chunking, embeddings
│   │   │   ├── news/            # RSS & API source adapters, news collector, scheduler
│   │   │   └── tts/             # Natural voice profile & speech service
│   │   ├── config.py            # Unified environment configuration
│   │   └── main.py              # FastAPI app factory, lifespan, CORS, and static mount
│   └── requirements.txt         # Production backend dependencies
├── frontend/
│   ├── assets/images/           # SVG mascots, icons, and company logos
│   ├── css/                     # Aurora Blue design system, themes, and responsive stylesheets
│   ├── js/                      # api.js, config.js, dashboard.js, chatbot.js, voice.js, etc.
│   ├── pages/                   # dashboard.html, article.html, category.html, login.html, etc.
│   └── index.html               # Public homepage / landing page
├── scripts/
│   └── seed_postgres_from_sqlite.py  # Production PostgreSQL seeding migration script
├── render.yaml                  # Infrastructure-as-code blueprint for Render
├── Procfile                     # Web process definition for Render & Heroku
├── .env.example                 # Production environment variable template
└── .gitignore                   # Excludes credentials, databases, cache, and virtual environments
```

---

## Local Development Setup

### 1. Prerequisites
- Python 3.11+ (Python 3.14 compatible)
- Google Gemini API Key ([Google AI Studio](https://aistudio.google.com/))

### 2. Installation

```bash
# Clone the repository
git clone https://github.com/your-username/friday.git
cd friday

# Create and activate Python virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install backend dependencies
pip install -r backend/requirements.txt
```

### 3. Environment Configuration

Copy the `.env.example` file to `.env`:

```bash
cp .env.example .env
```

Set your Google Gemini API key:
```env
FRIDAY_GEMINI_API_KEY=your_actual_gemini_api_key_here
FRIDAY_JWT_SECRET=your_custom_secure_random_string
```

### 4. Running the Application

Start the FastAPI unified web server:

```bash
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

Open your browser at:
- **Web App:** [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **API Documentation (Swagger UI):** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **API Health Check:** [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)

---

## Production Deployment to Render

FRIDAY is pre-configured with a Render Blueprint (`render.yaml`) that deploys:
1. **Managed PostgreSQL Database (`friday-postgres`):** High-availability persistent database.
2. **Unified FastAPI Web Service (`friday-backend`):** Serves both the high-performance REST API and the static frontend UI directly on `https://your-service.onrender.com`.

### Option A: 1-Click Blueprint Deployment (Recommended)

1. Push your repository to **GitHub** (ensure private or public based on your preference).
2. Go to the [Render Dashboard](https://dashboard.render.com).
3. Click **New +** → **Blueprint**.
4. Connect your GitHub repository.
5. Render reads `render.yaml` automatically and configures:
   - Python 3.11+ build environment.
   - Build Command: `pip install -r backend/requirements.txt`.
   - Start Command: `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT`.
   - Linked PostgreSQL database connection string (`DATABASE_URL`).
6. In the Render Dashboard, fill in the secret environment variables:
   - `FRIDAY_GEMINI_API_KEY`: Your Google Gemini API key.
   - `FRIDAY_JWT_SECRET`: A secure random 64-character secret.
7. Click **Apply**.

### Option B: Manual Web Service Deployment

1. Create a **PostgreSQL** instance on Render named `friday-postgres`. Copy its Internal Database URL.
2. Create a **Web Service** on Render connected to your repository:
   - **Environment:** Python
   - **Build Command:** `pip install -r backend/requirements.txt`
   - **Start Command:** `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
3. Add Environment Variables:
   - `DATABASE_URL`: `postgresql://user:pass@host/db` (from step 1)
   - `FRIDAY_GEMINI_API_KEY`: Your Gemini API key
   - `FRIDAY_JWT_SECRET`: Random secure string
   - `FRIDAY_ENABLE_SCHEDULER`: `True`
   - `FRIDAY_HOST`: `0.0.0.0`
4. Click **Deploy Web Service**.

### Optional: Seeding Production Database from Local SQLite

To migrate pre-indexed articles, summaries, and vector embeddings to your production Render PostgreSQL database:

```bash
# Set your Render External PostgreSQL Connection URL
export FRIDAY_DATABASE_URL="postgresql://user:password@host.render.com/friday_db"

# Run the migration seeder script
python scripts/seed_postgres_from_sqlite.py
```

---

## Environment Variables Reference

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` / `FRIDAY_DATABASE_URL` | No | `sqlite:///backend/friday.db` | PostgreSQL connection string or local SQLite path |
| `FRIDAY_GEMINI_API_KEY` | **Yes** | `""` | Google Gemini API Key for conversational AI & RAG summaries |
| `FRIDAY_GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model variant |
| `FRIDAY_JWT_SECRET` | **Yes (Prod)**| `dev_secret_key` | Secret key for signing user authentication JWT tokens |
| `FRIDAY_HOST` | No | `0.0.0.0` | Host IP address to bind server |
| `PORT` / `FRIDAY_PORT` | No | `8000` | Port provided automatically by Render ($PORT) |
| `FRIDAY_ENABLE_SCHEDULER` | No | `True` | Set to `True` to enable automated 15-minute background RSS ingestion |
| `FRIDAY_NEWS_COLLECTION_INTERVAL` | No | `900` | News collection cycle frequency in seconds (default 15m) |
| `FRIDAY_TTS_VOICE_NAME` | No | `FRIDAY Natural Male` | Voice profile for Web Speech audio synthesis |
| `FRIDAY_CORS_ORIGINS` | No | `""` | Additional comma-separated external allowed CORS origins |

---

## Security & Privacy Guidelines

- **No Secrets in Source Control:** `.env`, `*.db`, SQLite files, `.venv`, and temporary test artifacts are strictly excluded via `.gitignore`.
- **Database Credentials:** In production, use Render secret environment variables; never hardcode passwords.
- **Client Storage:** Authentication tokens are stored in `sessionStorage` and automatically expire. Passwords are never stored on the frontend.
- **API Guardrails:** News collection feeds run through an HTML sanitization engine to block script injection.

---

## Verification & Testing

To run the automated master test suite covering database connections, news collection, RAG vector retrieval, AI chat intelligence, and auth flows:

```bash
python scratch/test_stage12_master.py
```

---

## License

MIT License. Designed and built with Google Gemini AI intelligence.
