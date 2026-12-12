# ResumeIQ AI 🤖

**Enterprise-grade AI-powered Resume Screening & Candidate Ranking Platform**

Screen 1000+ resumes in minutes. Natural language job matching. Real-time AI scoring.

![ResumeIQ AI Dashboard](./public/og-image.png)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📄 **Multi-format Parsing** | PDF, DOCX, ZIP, scanned PDFs (OCR) |
| 🤖 **GPT-4o Evaluation** | AI-powered candidate assessment with grade + recommendation |
| 🔍 **Natural Language Search** | "Senior Python dev, Django, AWS, 3+ years, Bangalore" |
| 🎯 **Weighted Scoring** | 8-dimension scoring engine with customizable weights |
| ⚡ **Real-time Progress** | WebSocket live updates as resumes are processed |
| 🔗 **Google Drive Sync** | Auto-process incoming resumes from a Drive folder |
| 📊 **Deep Analytics** | Score distribution, funnel, skills gap, location insights |
| 📥 **CSV / JSON Export** | Download filtered shortlists instantly |
| 🧠 **FAISS Semantic Search** | Vector similarity search across all candidates |
| 🎤 **Interview Kit** | GPT-4o generates tailored questions per candidate |

---

## 🏗️ Architecture

```
resumeiq-ai/
├── app/                    # Next.js 16 frontend
│   ├── dashboard/          # All dashboard pages (live-connected)
│   ├── login/ signup/      # Auth pages
│   └── page.tsx            # Landing page
├── backend/
│   └── app/
│       ├── api/v1/         # FastAPI endpoints
│       ├── services/
│       │   ├── parser/     # PDF/DOCX/OCR parsing
│       │   ├── scoring/    # 8-dimension scorer
│       │   ├── ai/         # GPT-4o + FAISS
│       │   └── storage/    # Supabase/S3/local
│       ├── tasks/          # Celery background workers
│       └── models/         # SQLAlchemy ORM models
├── components/             # Reusable React components
├── hooks/                  # Data-fetching hooks
├── context/                # Auth context
├── lib/api.ts              # Typed API client
├── docker-compose.yml      # Local dev (6 services)
├── render.yaml             # Render.com deployment
└── .github/workflows/      # GitHub Actions CI/CD
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+, Python 3.11+
- Docker & Docker Compose
- (Optional) OpenAI API key, Supabase project

### 1. Start Infrastructure
```bash
docker-compose up postgres redis -d
```

### 2. Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your keys

pip install -r requirements.txt
python -m spacy download en_core_web_sm

# Run migrations
alembic upgrade head

# Start API
uvicorn app.main:app --reload --port 8000

# Start Celery worker (new terminal)
celery -A app.tasks.celery_app.celery_app worker -Q resume_processing,ai_ranking -c 4 --loglevel=info
```

### 3. Frontend
```bash
# In root directory
npm install
npm run dev
```

Visit:
- 🌐 **Frontend**: http://localhost:3000
- 📖 **API Docs**: http://localhost:8000/docs
- 🌸 **Celery Monitor**: http://localhost:5555 (run with `--profile monitoring`)

---

## 🌐 Deployment

### One-Click Render Deploy
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/your-repo/resumeiq-ai)

Or deploy manually:
```bash
render blueprint apply --file render.yaml
```

### Required Environment Variables
| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `SECRET_KEY` | JWT signing secret (min 32 chars) |
| `OPENAI_API_KEY` | GPT-4o evaluation (optional, uses rule-based fallback) |
| `SUPABASE_URL` | Supabase storage URL (optional, uses local storage) |
| `SUPABASE_KEY` | Supabase anon key |

---

## 🔌 API Reference

Full interactive docs at `/docs` (Swagger UI) or `/redoc`.

### Key Endpoints

```
POST   /api/v1/auth/register          Register recruiter
POST   /api/v1/auth/login             Get JWT token
POST   /api/v1/jobs                   Create job pipeline
POST   /api/v1/resumes/upload         Upload single resume
POST   /api/v1/resumes/upload/bulk    Upload ZIP or multiple files
WS     /api/v1/resumes/ws/{job_id}    Real-time progress stream
GET    /api/v1/candidates/job/{id}    List + filter candidates
POST   /api/v1/screening/query        NL → criteria extraction
POST   /api/v1/screening/run          Run AI ranking
POST   /api/v1/ai/evaluate/{id}       GPT-4o candidate evaluation
POST   /api/v1/ai/interview-kit/{id}  Generate interview questions
POST   /api/v1/ai/compare             Side-by-side comparison
GET    /api/v1/ai/search/{job_id}     Semantic FAISS search
GET    /api/v1/candidates/job/{id}/export  CSV export
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, Tailwind CSS v4, Recharts |
| Backend | FastAPI, SQLAlchemy (async), Pydantic v2 |
| AI/ML | OpenAI GPT-4o, spaCy, FAISS |
| Parsing | PyMuPDF, python-docx, Tesseract OCR |
| Database | PostgreSQL 16, Redis 7 |
| Queue | Celery + Redis (3 worker queues) |
| Storage | Supabase Storage / AWS S3 / Local |
| Deploy | Docker, Render.com, GitHub Actions |

---

## 📄 License

MIT — Built with ❤️ for the recruitment industry.
