# COREBIT AI

A modular infrastructure-inspection platform. This starter repository establishes the web application, API, and live-frame transport. It does **not** yet contain a trained defect-detection or thermal-analysis model.

## Product scope

- Asset types: buildings, bridges, roads, dams
- Visual evidence: photos, videos, live camera
- Live capture: send every captured video frame to the backend transport
- Thermal evidence: upload-first, with an adapter boundary for supported external thermal cameras
- Users: individual inspectors and organization teams

## Architecture

- `frontend/`: React + TypeScript + Vite
- `backend/`: Python + FastAPI
- `docs/`: architecture and implementation notes
- Future modules: visual AI workers, thermal AI workers, PostgreSQL, object storage, organization access control

## Prerequisites

- Git
- Node.js LTS and npm
- Python 3.12+
- A modern browser with camera permission support

## Windows setup (PowerShell)

Open PowerShell in the repository directory.

### 1. Backend

``` powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If PowerShell blocks activation, run this once in that terminal:

``` powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Backend checks: - Health: <http://127.0.0.1:8000/health> - API docs: <http://127.0.0.1:8000/docs>

### 2. Frontend

Open a **second** PowerShell terminal:

``` powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173>.

### 3. Test live frame transport

1.  Start the backend and frontend.
2.  Open the frontend using `http://localhost:5173`.
3.  Click **Start camera** and allow camera permission.
4.  Click **Start stream**.
5.  The browser sends each available video frame as JPEG over a WebSocket.
6.  The backend acknowledges receipt; it does not run AI inference yet.

For camera access, use `localhost` during development or HTTPS in deployment. Browsers generally restrict camera access on insecure remote origins.

## Important live-processing note

The starter demonstrates frame capture and transport, not guaranteed real-time AI inference. It attempts to send every video frame made available by the browser. Network and server throughput are finite. The production pipeline must measure capture FPS, received FPS, inference FPS, queue depth and end-to-end latency. It must report backlog or overload and must never label an unprocessed frame as analysed.

## Next implementation milestones

1.  Add PostgreSQL and SQLAlchemy models for users, organizations, assets, inspections, media and findings.
2.  Add authentication and organization-level permissions.
3.  Add secure object storage for images and videos.
4.  Add a visual inference worker and expert-reviewed training dataset.
5.  Add thermal image ingestion preserving radiometric metadata where available.
6.  Add vendor-specific thermal camera adapters after selecting and testing hardware.
7.  Add reporting, audit history and field-pilot evaluation.

## Safety boundary

COREBIT records AI-generated suspected findings and supports qualified human review. It does not certify structural safety or replace required engineering inspections and NDT procedures.
