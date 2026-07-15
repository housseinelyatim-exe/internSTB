import httpx
from app.config import INTERNSHIP_SERVICE_URL
from app.store import projects

def bootstrap_projects():
    try:
        response = httpx.get(f"{INTERNSHIP_SERVICE_URL}/api/internships", timeout=10)
        response.raise_for_status()
        for project in response.json():
            if project["status"] == 0:  # ProjectStatus.Open
                projects[project["id"]] = {
                    "title": project["title"],
                    "requiredSkills": project["requiredSkills"],
                    "departmentId": project["departmentId"],
                }
        print(f"[bootstrap] Loaded {len(projects)} open project(s) from Internship.Service.")
    except httpx.HTTPError as e:
        print(f"[bootstrap] Could not reach Internship.Service ({e}). Starting with an empty project list.")