# FRIDAY – AI-Powered Global Technology News Companion

<p align="center">
  <strong>Your intelligent companion for understanding the world of technology.</strong>
</p>

<p align="center">
  An AI-powered technology news platform that brings together global technology updates, intelligent news discovery, detailed article explanations, and conversational AI in one place.
</p>

---

## 🌐 Live Demo

**Live Website:** (https://friday-frontend-production.up.railway.app)

**GitHub Repository:** [FRIDAY](https://github.com/YOUR-GITHUB-USERNAME/FRIDAY)

> The live website link will be added here once the production deployment is complete.

---

## 📌 About the Project

FRIDAY is an AI-powered global technology news platform designed to help users stay informed about the rapidly evolving technology industry.

Instead of visiting multiple websites to follow different technology developments, users can explore technology news through a centralized platform.

FRIDAY covers a broad range of technology domains, including Artificial Intelligence, Machine Learning, Large Language Models, semiconductors, GPUs, CPUs, cybersecurity, cloud computing, software development, robotics, startups, and technology careers.

The platform combines automated news collection, intelligent categorization, AI-generated explanations, and Retrieval-Augmented Generation (RAG) to make technology news easier to discover and understand.

FRIDAY is designed to go beyond simply displaying headlines. It aims to help users understand what happened, why it matters, the technology behind the development, and its potential impact on the industry.

---

## ✨ Key Features

### 📰 1. Global Technology News
- Collects technology news from multiple publishers and news sources.
- Covers major technology companies and emerging technology developments.
- Organizes articles into relevant technology categories.
- Reduces duplicate news entries.
- Provides access to the latest available technology updates.

### 🤖 2. AI-Powered News Intelligence
- Generates detailed AI-assisted news overviews.
- Explains complex technological developments in understandable language.
- Provides expanded article reports when sufficient source information is available.
- Helps users understand the significance and industry impact of important developments.

### 🧠 3. Retrieval-Augmented Generation (RAG)
- Processes news articles into smaller searchable chunks.
- Generates vector embeddings for semantic search.
- Retrieves relevant information to support AI responses.
- Combines semantic and keyword-based retrieval.
- Provides source references to help users verify information.

### 💬 4. Intelligent AI Chatbot
- Allows users to ask questions about technology.
- Helps users explore news and understand technical concepts.
- Uses relevant retrieved information to provide contextual answers.
- Connects news discovery with conversational AI.

### 🔐 5. User Authentication and Personalization
- User registration and login.
- Secure password handling.
- Token-based authentication.
- User preferences and profile management.
- Saved articles and chat history.

### 🔊 6. Voice Interaction
- Voice input for conversational interaction.
- Text-to-speech responses.
- A dedicated FRIDAY voice experience.

### 🖼️ 7. Visual News Experience
- Article images and relevant visual assets.
- Structured news cards and article pages.
- Category-based news discovery.
- Responsive interface for different screen sizes.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Database | SQLite (local development), PostgreSQL (production deployment) |
| ORM | SQLAlchemy |
| AI Integration | Google Gemini API |
| AI Architecture | Retrieval-Augmented Generation (RAG) |
| Embeddings | Vector embeddings |
| News Collection | RSS feeds and news APIs |
| Authentication | JWT-based authentication and password hashing |
| API Server | Uvicorn |
| Deployment | Render |
| Version Control | Git and GitHub |

---

## 🏗️ System Architecture

FRIDAY follows a frontend-backend architecture.

1. **Frontend:** Provides the user interface for browsing news, reading articles, managing profiles, and interacting with the chatbot.
2. **Backend:** FastAPI handles API requests, authentication, news operations, AI processing, and application logic.
3. **News Collection:** Collects news from configured RSS feeds and API sources.
4. **Database:** Stores application data, articles, user information, saved articles, and chat history.
5. **AI Processing:** Gemini supports AI-powered explanations and conversational responses.
6. **RAG Pipeline:** Chunks articles, generates embeddings, indexes content, and retrieves relevant information for contextual answers.
7. **Deployment:** The FastAPI application serves the frontend and backend through a unified production service.

---

## 📂 Project Structure

```text
FRIDAY/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   │   ├── ai/
│   │   │   ├── news/
│   │   │   └── tts/
│   │   ├── config.py
│   │   └── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   ├── pages/
│   └── index.html
│
├── scripts/
│   └── seed_postgres_from_sqlite.py
│
├── .env.example
├── .gitignore
├── README.md
└── render.yaml
```

---

## ⚙️ Installation and Setup

### Prerequisites

- Python 3.10 or later (use a version compatible with the project dependencies).
- Git.
- Google Gemini API key.
- A code editor such as VS Code.

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-GITHUB-USERNAME/FRIDAY.git
cd FRIDAY
```

### 2. Create a virtual environment

Windows:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Configure environment variables

Create a `.env` file using `.env.example` as a reference.

Add your own API key and required application configuration.

Never upload your actual `.env` file or expose API keys, passwords, or JWT secrets publicly.

### 5. Start the backend

From the project root:

```bash
uvicorn app.main:app --reload --app-dir backend
```

### 6. Open FRIDAY

Visit:

```text
http://127.0.0.1:8000
```

The application serves the frontend and backend through the FastAPI service.

---

## 🚀 Deployment

FRIDAY is configured for deployment using Render.

The deployment configuration is provided in:

```text
render.yaml
```

The production architecture uses:
- A Render web service for the FastAPI application.
- PostgreSQL for persistent production database storage.
- Environment variables for API keys and application secrets.
- A unified frontend and backend deployment.

Deployment instructions and the public website URL will be added after production deployment.

---

## 🔒 Security

- Passwords are handled using secure password hashing.
- Authentication uses token-based security.
- API keys and sensitive configuration belong in environment variables.
- Local databases and virtual environments are excluded from version control.
- Production secrets must be configured through the hosting provider.

---

## 🎯 Project Objectives

- Make global technology news easier to access.
- Help users understand complex technology developments.
- Integrate conversational AI with real news information.
- Demonstrate practical applications of Python, backend development, databases, AI, and RAG.
- Build and deploy a complete full-stack AI application.

---

## 🔮 Future Enhancements

- More global technology news sources.
- Improved multilingual news explanations.
- More advanced personalized news recommendations.
- Enhanced voice interaction.
- Additional AI research and industry intelligence features.
- Further improvements to search and retrieval accuracy.

---

## 👨‍💻 Author

**Project:** FRIDAY – AI-Powered Global Technology News Companion

**Developer:** Kaartika C

**GitHub:** kaartikachandran

---

## ⭐ Support

If you find this project interesting, consider giving the repository a star on GitHub!

**FRIDAY – Stay informed. Understand technology. Think smarter.**
