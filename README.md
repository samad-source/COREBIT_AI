# COREBIT AI — Integrated MVP Prototype

This is a clean, integrated development prototype with a React + TypeScript frontend and FastAPI + SQLite backend.

## Included
- Email/password registration, login, logout, HTTP-only session cookie
- Personal workspace and organisation workspace request flow
- Organisation request review/approval (prototype platform-admin endpoint)
- Organisation membership and roles
- Project CRUD and project-scoped records
- Inspections and evidence upload
- Blueprint file upload (PDF/images/DWG/DXF/IFC stored as files; parsing is not claimed)
- Reports and monitoring records
- Camera preview and live frame transport endpoint
- Concrete Intelligence page retained as a hardware-integration placeholder

## Requirements
- Python 3.11+
- Node.js 20+ and npm

## Run on Windows PowerShell
Terminal 1:
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```
Terminal 2:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open http://localhost:5173. API docs: http://127.0.0.1:8000/docs

## First-run organisation approval
Register an account, submit an organisation request from Workspace, then approve it from the prototype admin endpoint:
```http
POST http://127.0.0.1:8000/api/v1/admin/organisation-requests/{request_id}/approve
X-Prototype-Admin-Key: change-this-admin-key
```
The admin key is configured in `backend/.env`. This is a development-only approval mechanism, not production identity governance.

## Important boundaries
- This is a local MVP prototype, not a production deployment.
- Blueprint files are securely uploaded and catalogued; CAD/BIM interpretation is not implemented.
- Camera frames can be transported; no trained defect-detection model is connected.
- Concrete sensor telemetry is not connected to real hardware.
- Email delivery, Google OAuth, password reset email, object storage, malware scanning, and production-grade rate limiting need external configuration and hardening.
- Engineering findings require qualified human review; this software does not certify structural safety.
