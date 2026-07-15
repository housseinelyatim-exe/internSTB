import json
from google import genai
from app.config import GEMINI_API_KEY

_client = genai.Client(api_key=GEMINI_API_KEY)

def rank_projects(intern_skills: list[str], projects: dict[str, dict]) -> list[dict]:
    if not projects:
        return []

    project_lines = "\n".join(
        f'- id: "{pid}", title: "{p["title"]}", requiredSkills: {p["requiredSkills"]}'
        for pid, p in projects.items()
    )

    prompt = f"""You are matching an intern to internship projects based on skill overlap.

Intern skills: {intern_skills}

Projects:
{project_lines}

Score each project from 0 to 100 based on how well the intern's skills match its required skills.
Return ONLY a JSON array, no other text, in this exact format:
[{{"projectId": "...", "score": 0}}]
Sort by score descending."""

    try:
        response = _client.models.generate_content(
            model="gemini-3.5-flash",
            contents=prompt,
        )
    except Exception as e:
        print(f"[gemini] API call failed: {e}")
        return []

    text = response.text.strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        print(f"[gemini] Could not parse response as JSON: {text[:200]}")
        return []