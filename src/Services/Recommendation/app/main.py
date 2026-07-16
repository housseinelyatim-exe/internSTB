from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from app.auth import require_intern
from app.store import projects, profiles
from app.bootstrap import bootstrap_projects
from app.events_consumer import start_consumer_in_background
from app.gemini_client import rank_projects

@asynccontextmanager
async def lifespan(app: FastAPI):
    bootstrap_projects()
    start_consumer_in_background()
    yield

app = FastAPI(title="Recommendation.Service", lifespan=lifespan)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/api/recommendations/for-me")
def get_recommendations(user: dict = Depends(require_intern)):
    intern_skills = profiles.get(user["id"], [])
    ranked = rank_projects(intern_skills, projects)

    results = []
    for entry in ranked:
        project = projects.get(entry["projectId"])
        if project:
            results.append({
                "projectId": entry["projectId"],
                "title": project["title"],
                "score": entry["score"],
            })

    return {"internId": user["id"], "recommendations": results}