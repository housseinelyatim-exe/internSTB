from typing import Dict, List

profiles: Dict[str, List[str]] = {}          # internId -> skills
projects: Dict[str, dict] = {}                # projectId -> {title, requiredSkills, departmentId}