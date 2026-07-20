# InternSTB Postman collection

## Import
1. Postman → Import → select `InternSTB.postman_collection.json` plus both environment files.
2. Pick **InternSTB - Prod** or **InternSTB - Local** from the environment dropdown (top right).

## Suggested run order
1. **Identity - Auth → Register (Intern)** or **Login (Intern)** — captures `internToken` + `internId` automatically.
2. **Identity - Auth → Login (Department)** — captures `deptToken` (uses the seeded `dept.tech@stb.tn` account; change the `deptEmail`/`deptPassword` collection variables if that account doesn't exist in your environment).
3. For anything under **Identity - Users (Admin)**, set `adminEmail`/`adminPassword` collection variables first (no default — Admin accounts aren't self-registrable) and run **Login (Admin)**.
4. **Internship → Create Internship** — captures `projectId` automatically.
5. **Application - Profile → Upsert My Profile** — needed before applying (skills matter for the AI ranking too).
6. **Application - Applications → Apply To Internship** — captures `applicationId` automatically.
7. From there, **Update Application Status** requests, **Get My Recommendations**, etc. all just work off the captured variables.

## Notes
- **CV / picture upload requests** ship with an empty file field — Postman can't attach a file on your behalf. Open the request's Body tab and select a real file before sending.
- **Delete Internship** is destructive and not meant to be run as part of a normal pass — run it deliberately.
- **Health Check** (Recommendation.Service) bypasses the Gateway's `/api` prefix — it only resolves if `baseUrl` points directly at the service (e.g. `http://localhost:8000`), not through the Gateway.
- Role numbers: Admin=0, Department=1, Intern=2. Application status: Submitted=0, Reviewed=1, Accepted=2, Rejected=3. Education level: HighSchool=0, Bachelor=1, Master=2, Engineering=3, Doctorate=4. Gender: Male=0, Female=1.
