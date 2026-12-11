# CodeForge IDE

CodeForge IDE is a browser-based coding workspace for Python, C++, Java, and HTML/CSS/JavaScript. It provides a Monaco-powered editor, standard-input support, Docker-isolated code execution, shareable saved snippets, and a live browser preview for web projects.

## Features

- Monaco code editor with syntax highlighting
- Python, C++, and Java execution
- HTML, CSS, and JavaScript preview
- Multiple files per project
- Standard input for interactive programs
- Execution timeout and output limits
- Saved snippets stored in PostgreSQL
- Shareable snippet URLs
- Redis-based execution rate limiting
- Sandboxed Docker containers with networking disabled

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Monaco Editor |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Databases | PostgreSQL 16, Redis 7 |
| Execution | Docker |

## Supported Languages

| Language | Main file | Additional file types |
| --- | --- | --- |
| Python | `main.py` | `.py` |
| C++ | `main.cpp` | `.cpp`, `.h`, `.hpp` |
| Java | `Main.java` | `.java` |
| HTML | `index.html` | `.html`, `.css`, `.js` |

Code execution limits:

- Maximum 10 files per project
- Maximum 50 KB per file
- Maximum 200 KB total source size
- Maximum 10,000 characters of standard input
- Maximum 5-second execution time
- Maximum 100 KB output per stream

## Prerequisites

- Windows with Docker Desktop
- Python 3
- Node.js and npm
- Docker must be running before code execution

## Quick Start on Windows

From the project root, run:

```bat
start.bat
```

The launcher creates the Python virtual environment, installs dependencies when needed, starts the FastAPI backend, and starts the Vite frontend.

Open:

- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs

## Manual Setup

### 1. Create the PostgreSQL volume

The Docker Compose configuration uses an existing external volume:

```bat
docker volume create codeforge_postgres_data
docker compose up -d
```

PostgreSQL is available on port `5432`, and Redis is available on `127.0.0.1:6379`.

### 2. Build the execution images

From the project root:

```bat
docker build -f docker-images/python.Dockerfile -t codeforge-python:1.0 .
docker build -f docker-images/cpp.Dockerfile -t codeforge-cpp:1.0 .
docker build -f docker-images/java.Dockerfile -t codeforge-java:1.0 .
```

### 3. Initialize PostgreSQL

```bat
cd backend
py -3 -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
python -m app.init_db
```

### 4. Start the backend

```bat
cd backend
.venv\Scripts\activate
python -m uvicorn app.main:app --reload
```

The backend runs at http://127.0.0.1:8000.

### 5. Start the frontend

Open a second terminal:

```bat
cd frontend
npm install
npm run dev
```

The frontend runs at http://localhost:5173.

## Configuration

Environment variables can be placed in a root `.env` file.

```env
DATABASE_URL=postgresql+psycopg://codeforge:codeforge_dev_password@localhost:5432/codeforge_db
REDIS_URL=redis://localhost:6379/0
```

Defaults are provided by the backend, so `.env` is optional when using Docker Compose with the default credentials.

For a custom frontend API URL, create `frontend/.env.local`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

## API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | Application status |
| `GET` | `/health` | Basic health check |
| `GET` | `/health/services` | PostgreSQL and Redis health |
| `POST` | `/api/v1/execute` | Execute source code |
| `POST` | `/api/v1/snippets` | Save a snippet |
| `GET` | `/api/v1/snippets/{slug}` | Load a snippet |

Code execution endpoint request example:

```json
{
  "language": "python",
  "files": {
    "main.py": "print('Hello, CodeForge!')"
  },
  "stdin": ""
}
```

Code execution responses include:

```json
{
  "status": "success",
  "stdout": "Hello, CodeForge!\n",
  "stderr": "",
  "execution_time": 0.42,
  "message": "Program executed successfully."
}
```

Execution requests are limited to 10 requests per client IP during a 60-second sliding window.

## Development Commands

Frontend:

```bat
cd frontend
npm run dev
npm run build
npm run lint
npm run preview
```

Backend:

```bat
cd backend
.venv\Scripts\activate
python -m uvicorn app.main:app --reload
python -m app.init_db
```

Services:

```bat
docker compose up -d
docker compose down
docker compose ps
```

## Execution Security

For Python, C++, and Java jobs, the backend starts a fresh Docker container with:

- No container network access
- A read-only root filesystem
- Dropped Linux capabilities
- Non-root execution
- Memory and CPU limits
- Process limits
- A temporary writable `/tmp` filesystem
- A 5-second timeout
- Automatic container cleanup

## Project Structure

```text
CodeForge-IDE/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── runner.py
│   │   ├── schemas.py
│   │   ├── models.py
│   │   ├── database.py
│   │   ├── init_db.py
│   │   ├── redis_client.py
│   │   └── rate_limiter.py
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.tsx
│       ├── components/
│       └── services/
├── docker-images/
│   ├── python.Dockerfile
│   ├── cpp.Dockerfile
│   └── java.Dockerfile
├── docker-compose.yaml
└── start.bat
```

## Troubleshooting

**Docker execution says Docker is unavailable**

- Start Docker Desktop.
- Confirm Docker responds with `docker version`.
- Verify the three `codeforge-*:1.0` images exist with `docker images`.

**PostgreSQL or Redis is unavailable**

```bat
docker compose up -d
docker compose ps
```

Check service health at http://127.0.0.1:8000/health/services.

**The frontend cannot reach the backend**

- Confirm the backend is running on port `8000`.
- Use `VITE_API_BASE_URL` in `frontend/.env.local` if the backend URL differs.
- Restart the Vite development server after changing environment variables.
