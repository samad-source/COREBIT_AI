from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app import models  # noqa: F401
from app.api.routes.auth import router as auth_router
from app.api.routes.live import router as live_router
from app.core.config import settings
from app.db import Base, engine

Base.metadata.create_all(bind=engine)
app = FastAPI(title=settings.app_name, version="0.2.0")
app.add_middleware(
    CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Content-Type"],
)
app.include_router(auth_router, prefix=settings.api_v1_prefix)
app.include_router(live_router, prefix=settings.api_v1_prefix)

@app.get("/health", tags=["system"])
def health():
    return {"status":"ok","service":"corebit-api","environment":settings.environment,"authentication":"enabled","ai_inference":"not_configured"}
