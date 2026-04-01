from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine
from app import models
from app.auth.router import router as auth_router
from app.projects.router import router as projects_router
from app.tasks.router import router as tasks_router
from app.performance.router import router as performance_router
from app.ai.router import router as ai_router

# Create all tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="TaskFlow AI API",
    description="Smart Employee Work Tracking System",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(tasks_router)
app.include_router(performance_router)
app.include_router(ai_router)

@app.get("/")
def root():
    return {"message": "TaskFlow AI API is running 🚀", "docs": "/docs"}

@app.get("/health")
def health():
    return {"status": "healthy"}
