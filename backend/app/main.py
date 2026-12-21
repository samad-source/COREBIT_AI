from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes.live import router as live_router

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="COREBIT AI infrastructure inspection API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(live_router, prefix=settings.api_v1_prefix)


@app.get("/health", tags=["system"])
async def health():
    return {
        "status": "ok",
        "service": "corebit-api",
        "environment": settings.environment,
        "ai_inference": "not_configured",
    }
