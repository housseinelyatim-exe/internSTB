
Stb internship platform · MD
# InternSTB — STB Internship Management Platform
 
**Project type:** Microservices-based internship management & matching platform for Société Tunisienne de Banque (STB)
**Deadline:** 31/07
**Stack:** .NET (C#), Docker, Kubernetes (k3s), RabbitMQ, PostgreSQL, Prometheus, Grafana, GitHub Actions
**Deployment:** AWS (EC2 + k3s, RDS, S3, ECR) — Free Tier (6 months) + $100 AWS credit
 
---
 
## 1. Project Overview
 
### 1.1 Problem
Each department at STB posts internship opportunities manually, with no centralized system to manage postings, applications, or matching interns to relevant projects based on their skills.
 
### 1.2 Solution
A microservices platform where:
- **Departments** post internship projects (title, description, required skills, capacity, deadlines).
- **Interns (students)** create accounts, build a profile (skills, education, CV), and apply to projects.
- An **AI recommendation layer** suggests the most relevant projects to each intern based on their profile/CV.
- **Admins** manage all accounts and moderate postings/applications globally.
### 1.3 Actors & Roles
| Role | Capabilities |
|---|---|
| Admin | Manage all accounts, moderate projects/applications, global oversight |
| Department (HR/manager) | Post/edit/close internship projects, review applications, accept/reject |
| Intern (student) | Register, build profile + upload CV, view recommended projects, apply, track application status |
 
---
 
## 2. Architecture
 
### 2.1 Style
Microservices architecture, containerized with Docker, orchestrated with Kubernetes (k3s on a single AWS EC2 instance for this deadline). Services communicate synchronously via REST (through an API Gateway) and asynchronously via RabbitMQ events.
 
### 2.2 Services
 
| Service | Responsibility | Tech |
|---|---|---|
| **Identity.Service** | Accounts, authentication (JWT), roles (Admin/Department/Intern) | .NET |
| **Internship.Service** | Departments post/manage internship projects | .NET |
| **Application.Service** | Intern profile, CV metadata, applications, status workflow, admin oversight | .NET |
| **Recommendation.Service** | AI layer — matches intern profile/CV against open projects | Python (FastAPI) |
| **Notification.Service** | Consumes events, sends emails on key actions | .NET (worker, no public API) |
| **Gateway** | Single entry point, routes requests to services | .NET (YARP or Ocelot) |
 
> Document storage (CVs) is merged into Application.Service to reduce scope — files are uploaded to **AWS S3**, with the S3 object URL/key stored in the DB (see 2.9).
 
### 2.3 Data
One **AWS RDS PostgreSQL** instance (db.t3.micro/db.t4g.micro, Free Tier eligible for 12 months), **separate schema per service** (logical isolation without the operational overhead of one DB per service). Running Postgres on managed RDS instead of as a container keeps the EC2 instance's RAM free for the actual services. Can be split into true DB-per-service later if the project continues beyond the deadline.
 
### 2.4 Communication
 
**Synchronous (REST via Gateway):**
- Frontend → Gateway → routes to the right service by path.
**Asynchronous (RabbitMQ + MassTransit):**
| Event | Published by | Consumed by |
|---|---|---|
| `ProfileUpdated` | Application.Service | Recommendation.Service |
| `ProjectPosted` | Internship.Service | Recommendation.Service, Notification.Service |
| `ApplicationSubmitted` | Application.Service | Notification.Service |
| `ApplicationStatusChanged` | Application.Service | Notification.Service |
 
### 2.5 AI Recommendation Layer
Approach chosen for this timeline: **content-based matching** (no model training required).
1. Extract skills/keywords from intern CV (keyword extraction or LLM API call returning structured JSON).
2. Extract required skills from each open `InternshipProject`.
3. Compute similarity (TF-IDF / cosine similarity) between intern profile and each project.
4. Return ranked list of top matches to the intern's dashboard.
This can later be upgraded to embeddings + vector search (e.g. pgvector) without changing the service's API contract — only the internal algorithm changes.
 
### 2.6 Observability
- **Serilog** structured logging in each .NET service (console sink).
- **prometheus-net** exposing `/metrics` per service.
- **Prometheus** scrapes all services + RabbitMQ exporter.
- **Grafana** dashboards: (1) service health/latency, (2) RabbitMQ queue depth.
### 2.7 CI/CD
- **GitHub Actions** — full pipeline: build → test → docker build/push (to ECR) → deploy to k3s on EC2.
### 2.8 Deployment
Single **AWS EC2 t3.medium** instance (2 vCPU, 4GB RAM) running **k3s** (lightweight Kubernetes distribution, easy to install, real k8s under the hood). A t3.medium is required rather than the free-tier-only t2/t3.micro (1GB RAM), since running 6+ services + RabbitMQ + Prometheus + Grafana as pods needs more headroom. The $100 AWS credit covers this comfortably for the project duration (see 2.9 for cost breakdown).
 
### 2.9 AWS Services Used
 
| Component | AWS Service | Notes |
|---|---|---|
| **Compute (k3s cluster)** | EC2 t3.medium | ~$30/month on-demand; not free-tier eligible but covered by the $100 credit |
| **Database** | RDS PostgreSQL (db.t3.micro/db.t4g.micro) | Free Tier eligible: 750 hrs/month, 20GB storage, 12 months |
| **File storage (CVs)** | S3 | Free Tier eligible: 5GB storage, 20,000 GET / 2,000 PUT per month |
| **Container registry** | ECR | Free Tier eligible: 500MB/month private repo storage |
| **Networking** | EC2 Security Groups, Elastic IP | Elastic IP is free while attached to a running instance — keeps ingress/domain stable |
| **Monitoring (optional)** | CloudWatch | Free tier basic metrics; Prometheus/Grafana (self-hosted on the cluster) remain the primary observability stack since there's enough RAM to run them continuously |
 
**Cost management:**
- Estimated cost: ~$30/month for EC2 (RDS/S3/ECR stay within Free Tier at this project's scale) → comfortably within the $100 credit for the active build/demo period.
- **Stop (not terminate) the EC2 instance** when not actively developing or demoing — stopped instances aren't billed for compute, only for EBS storage (a few cents/month). Start it again before a defense/demo.
- Set an **AWS Budget alert** (e.g. at $20/$50/$80) to get notified before the credit runs low.
---
 
## 3. Repository Structure
 
```
stb-internship-platform/
├── src/
│   ├── Services/
│   │   ├── Identity/
│   │   │   ├── Identity.API/
│   │   │   ├── Identity.Application/
│   │   │   ├── Identity.Domain/
│   │   │   ├── Identity.Infrastructure/
│   │   │   └── Identity.Tests/
│   │   ├── Internship/            (same layered structure)
│   │   ├── Application/           (same layered structure, includes profile + documents)
│   │   ├── Recommendation/        # Python FastAPI service
│   │   └── Notification/          (consumer/worker only)
│   ├── ApiGateway/
│   │   └── Gateway.API/
│   └── BuildingBlocks/
│       ├── EventBus/              # RabbitMQ + MassTransit abstraction
│       ├── Common/                # shared kernel, base entities
│       └── Observability/         # Serilog + Prometheus setup
├── k8s/
│   ├── base/                      # identity, internship, application, recommendation, notification, gateway, rabbitmq, prometheus, grafana, ingress
│   └── overlays/
│       ├── dev/
│       └── prod/
├── docker-compose.yml              # local dev: all services + rabbitmq + postgres + grafana
├── .github/workflows/
│   ├── ci-identity.yml
│   ├── ci-internship.yml
│   ├── ci-application.yml
│   ├── ci-recommendation.yml
│   ├── ci-notification.yml
│   ├── ci-gateway.yml
│   └── cd-deploy.yml
├── monitoring/
│   ├── prometheus/prometheus.yml
│   └── grafana/dashboards/
└── docs/
    └── architecture.md
```
 
---
 
## 4. Steps to Build
 
### Step 1 — Foundations
- Set up monorepo, solution structure, shared BuildingBlocks (Common, EventBus, Observability).
- Set up PostgreSQL with per-service schemas.
- Set up local `docker-compose.yml` (Postgres, RabbitMQ, services, Grafana, Prometheus).
### Step 2 — Core Services (functional first, no infra yet)
- **Identity.Service**: registration/login for Admin, Department, Intern; JWT issuing; role claims.
- **Internship.Service**: CRUD for internship projects (department-owned).
- **Application.Service**: intern profile + CV upload, application creation, status workflow (submitted → reviewed → accepted/rejected), admin endpoints.
### Step 3 — Async & AI Layer
- Wire RabbitMQ + MassTransit; implement the 4 core events.
- Build **Notification.Service** as an event consumer (email on key actions).
- Build **Recommendation.Service** (Python/FastAPI): skill extraction + similarity ranking, exposed as `/recommendations/{internId}`.
### Step 4 — Gateway & Integration
- Build API Gateway (YARP/Ocelot), route all services through it.
- End-to-end integration testing across the full application → recommendation → notification flow.
### Step 5 — Containerization & Orchestration
- Dockerfile per service.
- Push images to **ECR**.
- Provision **RDS PostgreSQL** and an **S3** bucket for CV storage; update service configs/secrets accordingly.
- Write k8s manifests (Deployments, Services, ConfigMaps, Secrets) for each service + RabbitMQ + Prometheus + Grafana (Postgres now runs on RDS, not as a pod).
- Launch **EC2 t3.medium**, install k3s, deploy manifests.
### Step 6 — Observability
- Add Prometheus metrics endpoints to each service.
- Configure Prometheus scrape config.
- Build Grafana dashboards (service health, RabbitMQ queues).
### Step 7 — CI/CD
- GitHub Actions: build/test/lint per service, build & push Docker images to **ECR**.
- CD workflow: deploy images to k3s on the EC2 instance (kubectl apply or Helm).
### Step 8 — Final Testing & Documentation
- Full end-to-end test on the deployed AWS environment.
- Fix bugs found during real deployment (networking, secrets, ingress, RDS/S3 connectivity).
- Set up an AWS Budget alert; stop the EC2 instance when not actively testing/demoing.
- Write final report/documentation, architecture diagrams, demo script.
---
 
## 5. Timeline (3–4 weeks to 31/07)
 
| Dates | Focus | Deliverable |
|---|---|---|
| **Week 1** (Jul 8–14) | Repo scaffold, Identity + Internship + Application services (CRUD only), Postgres schemas, local docker-compose | Core services running locally, basic auth working |
| **Week 2** (Jul 15–21) | RabbitMQ events, Notification.Service, Recommendation.Service (matching logic), API Gateway, integration testing | Full application flow works locally end-to-end |
| **Week 3** (Jul 22–26) | Dockerfiles, ECR push, provision RDS + S3, launch EC2 + k3s setup, k8s manifests, Prometheus + Grafana, GitHub Actions pipelines | Platform deployed on AWS with monitoring & CI/CD |
| **Week 4** (Jul 27–31) | Deploy final version, full E2E testing on AWS, bug fixing, write documentation/report | Finished, deployed, documented project |
 
### Cut-scope priorities if time runs short (in order of what to drop first)
1. Advanced recommendation algorithm (keep simple TF-IDF/keyword matching, skip embeddings)
2. Grafana dashboard polish (keep one basic dashboard)
3. Separate Document.Service (already merged into Application.Service by design)
---
 
## 6. Frontend
 
### 6.1 Approach
A single SPA (not split per-role apps) that talks **only to the API Gateway** — never directly to individual microservices. This keeps the frontend decoupled from backend service changes/scaling.
 
### 6.2 Stack
- **React + Vite + TypeScript** — fastest to build with given the deadline (Angular is also viable if preferred, but React is quicker to demo).
- **Routing**: React Router, with role-based route guards.
- **Data fetching/state**: React Query (TanStack Query) — caching, loading/error states, refetch handled automatically.
- **Auth**: JWT (stored in memory or httpOnly cookie), decoded for role claims, attached via an Axios interceptor.
- **UI**: Tailwind CSS + shadcn/ui (or MUI) — avoids building a design system from scratch.
- **Forms**: React Hook Form + Zod for validation (CV upload, project posting, etc.).
### 6.3 Structure
 
```
frontend/
├── src/
│   ├── api/
│   │   ├── client.ts              # axios instance, base URL = Gateway, interceptors (JWT, error handling)
│   │   ├── identity.api.ts
│   │   ├── internship.api.ts
│   │   ├── application.api.ts
│   │   └── recommendation.api.ts
│   ├── auth/
│   │   ├── AuthContext.tsx         # current user, role, token
│   │   ├── ProtectedRoute.tsx      # role-based route guard
│   │   └── useAuth.ts
│   ├── features/
│   │   ├── auth/                   # login, register pages
│   │   ├── intern/
│   │   │   ├── ProfilePage.tsx     # CV upload, skills form
│   │   │   ├── RecommendationsPage.tsx
│   │   │   ├── ApplyPage.tsx
│   │   │   └── MyApplicationsPage.tsx
│   │   ├── department/
│   │   │   ├── PostProjectPage.tsx
│   │   │   ├── MyProjectsPage.tsx
│   │   │   └── ReviewApplicationsPage.tsx
│   │   └── admin/
│   │       ├── ManageUsersPage.tsx
│   │       ├── ManageProjectsPage.tsx
│   │       └── DashboardPage.tsx
│   ├── components/                 # shared UI: Navbar, Table, Modal, FileUpload, StatusBadge
│   ├── layouts/
│   │   ├── InternLayout.tsx
│   │   ├── DepartmentLayout.tsx
│   │   └── AdminLayout.tsx
│   ├── router.tsx                  # routes + role guards wired together
│   ├── types/                      # shared TS interfaces mirroring backend DTOs
│   └── main.tsx
├── index.html
├── vite.config.ts
├── tailwind.config.js
└── Dockerfile                      # multi-stage: build with node, serve with nginx
```
 
### 6.4 Communication with backend
Everything goes through a single base URL (the Gateway):
 
```
VITE_API_BASE_URL=https://api.stb-internship.tn
```
 
```ts
// api/client.ts
import axios from "axios";
 
const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL });
 
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token"); // or in-memory, safer
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
 
export default client;
```
 
Each `*.api.ts` file calls Gateway routes only (e.g. `client.get("/internship/projects")`, `client.get("/recommendation/for-me")`, `client.post("/application/apply")`). The Gateway routes these to the right microservice — the frontend never needs to know which service handles what.
 
### 6.5 Role-based routing
 
```tsx
<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route element={<ProtectedRoute role="Intern" />}>
    <Route path="/intern/*" element={<InternLayout />}>
      <Route path="recommendations" element={<RecommendationsPage />} />
      <Route path="applications" element={<MyApplicationsPage />} />
    </Route>
  </Route>
  <Route element={<ProtectedRoute role="Department" />}>
    <Route path="/department/*" element={<DepartmentLayout />}>
      <Route path="projects" element={<MyProjectsPage />} />
    </Route>
  </Route>
  <Route element={<ProtectedRoute role="Admin" />}>
    <Route path="/admin/*" element={<AdminLayout />} />
  </Route>
</Routes>
```
 
### 6.6 Deployment
Build the React app into static files, serve with **Nginx** in its own container, pushed to **ECR** and deployed as another Deployment/Service in the same k3s cluster on the EC2 instance. Put it behind the same Ingress as the Gateway: `/` → frontend, `/api` → Gateway.
