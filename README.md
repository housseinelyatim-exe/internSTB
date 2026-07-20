# InternSTB — STB Internship Management Platform

A microservices-based internship management and matching platform built for Société Tunisienne de Banque (STB). Departments post internship projects, interns build a profile and apply, an AI recommendation layer ranks open projects against each intern's skills, and admins moderate accounts and oversee the whole system.

**Status:** Backend (5 services + gateway) and frontend are both built, containerized, and deployed to AWS (k3s) with CI/CD, TLS, and monitoring. Live at **https://internstb.houssein.app**. See [Project Status](#project-status) for details.

---

## Table of contents

- [Actors & Roles](#actors--roles)
- [Architecture](#architecture)
- [Async events](#async-events-rabbitmq--masstransit)
- [AI recommendation approach](#ai-recommendation-approach)
- [Database schema](#database-schema)
- [API reference](#api-reference)
- [Frontend](#frontend)
- [Repository structure](#repository-structure)
- [Local development](#local-development)
- [Deployment](#deployment)
- [CI/CD pipeline](#cicd-pipeline)
- [Monitoring](#monitoring)
- [Third-party services](#third-party-services)
- [Security & configuration](#security--configuration)
- [Project status](#project-status)

---

## Actors & Roles

| Role | Capabilities |
|---|---|
| **Admin** | Manage all accounts (suspend/activate), global oversight dashboard |
| **Department** | Post/edit internship projects, review applications and leave feedback, accept/reject |
| **Intern** | Register, build a profile (with photo + CV), view AI-ranked recommendations, apply, track application status and feedback |

---

## Architecture

Microservices, each independently deployable, containerized with Docker and orchestrated with **k3s** (lightweight Kubernetes) on a single AWS EC2 instance. Synchronous traffic goes through a single API Gateway (YARP); services also communicate asynchronously via **RabbitMQ + MassTransit**. The frontend is a separate static React SPA served by nginx, sharing the same domain and TLS certificate as the API via path-based Ingress routing.

```mermaid
flowchart TD
    User(["Browser"]) -->|HTTPS| Ingress["Traefik Ingress\ninternstb.houssein.app\nTLS via cert-manager / Let's Encrypt"]
    Ingress -->|"/"| Frontend["Frontend\nReact SPA on nginx"]
    Ingress -->|"/api/*"| Gateway["Gateway\n.NET 8 · YARP reverse proxy"]

    Gateway --> Identity["Identity.Service"]
    Gateway --> Internship["Internship.Service"]
    Gateway --> AppSvc["Application.Service"]
    Gateway --> Recommendation["Recommendation.Service\nPython/FastAPI · in-memory"]

    Identity --> RDS[("RDS PostgreSQL\none schema per service")]
    Internship --> RDS
    AppSvc --> RDS
    Notification["Notification.Service\n(no public API, consumer only)"] --> RDS

    AppSvc -->|CV uploads| S3[("S3\npresigned URLs")]
    AppSvc -->|profile pictures| Cloudinary[("Cloudinary")]

    Identity -.->|publish| RabbitMQ{{"RabbitMQ"}}
    Internship -.->|publish| RabbitMQ
    AppSvc -.->|publish| RabbitMQ
    RabbitMQ -.->|consume| Notification
    RabbitMQ -.->|consume| Recommendation

    Notification -->|REST: resolve email| Identity
    Notification -->|send email| SendGrid[["SendGrid"]]
    Recommendation -->|bootstrap open projects on startup| Internship
    Recommendation -->|rank projects| Gemini[["Gemini API"]]
```

### Services

| Service | Responsibility | Tech | Database |
|---|---|---|---|
| **Gateway** | Single entry point; routes `/api/*` to the right service; CORS | .NET 8 (YARP) | — |
| **Identity.Service** | Registration/login, JWT issuance, password reset, roles, account suspension | .NET 8 | `identity` schema |
| **Internship.Service** | Departments post/manage internship projects | .NET 8 | `internship` schema |
| **Application.Service** | Intern profile (+ photo via Cloudinary, CV via S3), applications, review workflow | .NET 8 | `application` schema |
| **Notification.Service** | Event consumer only (no public API); sends branded HTML emails via SendGrid | .NET 8 | `notification` schema |
| **Recommendation.Service** | Ranks open projects against an intern's profile using the Gemini API | Python (FastAPI) | none — in-memory, rebuilt from an HTTP bootstrap call + RabbitMQ events |

All .NET services follow the same layered structure: `*.Domain` → `*.Application` → `*.Infrastructure` → `*.API` (+ `*.Tests`). PostgreSQL runs as a **single managed RDS instance** shared by all four .NET services, separated by **schema**, not by database — there are no cross-service foreign keys (by design, in a microservices setup); `DepartmentId`/`InternId`/`ProjectId`/`RecipientId` are plain `uuid` columns resolved at the application layer.

Recommendation.Service is the one outlier: it has no database at all. On startup it pulls all currently-open projects from Internship.Service over HTTP, then keeps its in-memory store current by consuming `ProfileUpdated` and `ProjectPosted` off RabbitMQ directly via `pika` (not a MassTransit client — Python has none — but targeting the exact fanout-exchange naming convention MassTransit's .NET publishers create, `EventBus.Events:<EventName>`). State is lost and rebuilt from scratch on every restart.

---

## Async events (RabbitMQ + MassTransit)

| Event | Fields | Published by | Consumed by |
|---|---|---|---|
| `ProjectPosted` | `ProjectId, DepartmentId, Title, RequiredSkills, PostedAt` | Internship.Service | Recommendation.Service, Notification.Service (log only) |
| `ProfileUpdated` | `InternId, Skills, UpdatedAt` | Application.Service | Recommendation.Service, Notification.Service (log only) |
| `ApplicationSubmitted` | `ApplicationId, InternId, ProjectId, SubmittedAt` | Application.Service | Notification.Service |
| `ApplicationStatusChanged` | `ApplicationId, InternId, ProjectId, OldStatus, NewStatus, ReviewerNote?, ChangedAt` | Application.Service | Notification.Service |
| `PasswordResetRequested` | `UserId, Email, ResetToken, RequestedAt` | Identity.Service | Notification.Service |

`OldStatus`/`NewStatus` are plain strings (the enum `.ToString()`'d at the publish site), not the numeric enum. Event contracts live in `src/BuildingBlocks/EventBus/Events/`, shared between publisher and consumer projects.

---

## AI recommendation approach

Content-based matching, no model training or embeddings: an intern's skills and every open project's required skills are sent to the **Gemini API** in a single prompt asking it to return a JSON array of `{projectId, score}` (0–100), which is parsed and returned sorted descending. There's no retry or fallback — on any error or malformed response, Recommendation.Service just returns an empty list rather than degrading to a naive keyword match.

---

## Database schema

Single RDS PostgreSQL instance (`internstb`), one schema per .NET service. No foreign-key constraints across (or even within) schemas — relationships shown below are logical/application-level only.

```mermaid
erDiagram
    USERS ||--o| INTERN_PROFILES : "InternId (app-level)"
    USERS ||--o{ APPLICATIONS : "InternId"
    USERS ||--o{ INTERNSHIP_PROJECTS : "DepartmentId"
    INTERNSHIP_PROJECTS ||--o{ APPLICATIONS : "ProjectId"
    USERS ||--o{ NOTIFICATION_LOGS : "RecipientId"

    USERS {
        uuid Id PK
        text Email
        text PasswordHash
        int Role "Admin 0, Department 1, Intern 2"
        timestamptz CreatedAt
        text PasswordResetTokenHash "nullable"
        timestamptz PasswordResetTokenExpiresAt "nullable"
        bool IsActive "default true"
    }

    INTERNSHIP_PROJECTS {
        uuid Id PK
        uuid DepartmentId
        text Title
        text Description
        text_array RequiredSkills
        int Capacity
        timestamptz Deadline
        int Status "Open 0, Closed 1"
        timestamptz CreatedAt
    }

    INTERN_PROFILES {
        uuid Id PK
        uuid InternId
        text FullName
        text NationalIdNumber "nullable"
        text PassportNumber "nullable"
        text School
        int EducationLevel "0 to 4"
        text_array Skills
        text CvUrl "nullable, S3 object key"
        text CvFileName "nullable"
        int Gender "nullable, Male 0 Female 1"
        text ProfilePictureUrl "nullable, Cloudinary URL"
        timestamptz UpdatedAt
    }

    APPLICATIONS {
        uuid Id PK
        uuid InternId
        uuid ProjectId
        int Status "Submitted 0 .. Rejected 3"
        timestamptz SubmittedAt
        timestamptz ReviewedAt "nullable"
        text ReviewerNote "nullable, emailed to intern"
    }

    NOTIFICATION_LOGS {
        uuid Id PK
        uuid RecipientId
        text RecipientEmail
        text EventType
        text Subject
        text Body
        bool Success
        text ErrorMessage "nullable"
        timestamptz SentAt
    }
```

`NOTIFICATION_LOGS` is an audit trail of every notification attempt (sent or failed), not a preferences table — every event handled by Notification.Service writes a row here regardless of whether it actually emails anyone.

---

## API reference

All routes are reached through the Gateway (`https://internstb.houssein.app/api/...`); the Gateway forwards paths unchanged to each service.

### Identity.Service

| Method | Path | Auth |
|---|---|---|
| POST | `/api/auth/register` | — (Intern only — Department/Admin rejected with 403) |
| POST | `/api/auth/login` | — (rejects suspended accounts) |
| POST | `/api/auth/forgot-password` | — |
| POST | `/api/auth/reset-password` | — |
| PUT | `/api/auth/change-password` | Authenticated |
| GET | `/api/users/{id}` | — (internal lookup, no role restriction) |
| GET | `/api/users` | Admin |
| POST | `/api/users` | Admin — creates a Department or Admin account directly |
| PUT | `/api/users/{id}/status` | Admin (can't suspend self) |

### Internship.Service

| Method | Path | Auth |
|---|---|---|
| GET | `/api/internships` | — |
| GET | `/api/internships/{id}` | — |
| POST | `/api/internships` | Department |
| PUT | `/api/internships/{id}` | Department (must own the project) |
| DELETE | `/api/internships/{id}` | Department (must own the project) |

### Application.Service

| Method | Path | Auth |
|---|---|---|
| GET | `/api/profile/me` | Intern |
| PUT | `/api/profile/me` | Intern |
| PUT | `/api/profile/me/cv` | Intern (multipart upload → S3, presigned URL returned) |
| PUT | `/api/profile/me/picture` | Intern (multipart upload → Cloudinary, permanent URL returned) |
| GET | `/api/profile/{internId}` | Department, Admin |
| POST | `/api/applications` | Intern |
| GET | `/api/applications/mine` | Intern |
| GET | `/api/applications` | Department, Admin |
| PUT | `/api/applications/{id}/status` | Department, Admin — enforces `Submitted → Reviewed → Accepted/Rejected` |

### Recommendation.Service

| Method | Path | Auth |
|---|---|---|
| GET | `/api/recommendations/for-me` | Intern |
| GET | `/health` | — |

### Notification.Service

No public API — consumer-only, triggered by RabbitMQ events.

---

## Frontend

React 19 + Vite + TypeScript SPA, entirely in **French**, talking only to the Gateway.

- **Routing:** `react-router-dom`, role-gated via a `<ProtectedRoute>` wrapper
- **Data fetching:** `@tanstack/react-query`
- **Forms & validation:** `react-hook-form` + `zod`
- **UI:** Tailwind CSS v4 + shadcn/ui (Radix primitives)
- **Image cropping:** `react-easy-crop` for the profile-picture upload flow
- **HTTP:** `axios`, JWT attached from `localStorage` via an interceptor

| Area | Routes |
|---|---|
| Public | `/login`, `/register`, `/forgot-password`, `/reset-password` |
| Intern | `/internships`, `/internships/:id`, `/recommendations`, `/applications/mine`, `/profile` |
| Department | `/department/projects`, `/department/projects/new`, `/department/projects/:id/edit`, `/department/applications` |
| Admin | `/admin/oversight`, `/admin/accounts` |

---

## Repository structure

```
internSTB/
├── src/
│   ├── Services/
│   │   ├── Identity/          (Identity.API/.Application/.Domain/.Infrastructure/.Tests)
│   │   ├── Internship/        (same layered structure)
│   │   ├── Application/       (same layered structure; intern profile + CV/S3 + picture/Cloudinary)
│   │   ├── Notification/      (consumer/worker only, no public API)
│   │   └── Recommendation/    # Python FastAPI service, in-memory + Gemini
│   ├── ApiGateway/
│   │   └── Gateway.API/       # YARP reverse proxy + CORS
│   └── BuildingBlocks/
│       ├── EventBus/          # RabbitMQ + MassTransit event contracts
│       ├── Common/            # shared kernel
│       └── Observability/     # shared logging setup
├── frontend/                  # React + Vite + TypeScript SPA
│   ├── src/
│   │   ├── api/                # typed API clients, one file per domain
│   │   ├── components/         # shared UI (shadcn/ui in components/ui/)
│   │   ├── contexts/            # AuthContext
│   │   └── pages/               # intern/, department/, admin/, auth/
│   ├── Dockerfile              # multi-stage: Node build → nginx serve
│   └── nginx.conf              # SPA fallback + asset caching
├── k8s/base/                   # k8s manifests: rabbitmq, identity, internship, application,
│                                #   notification, recommendation, gateway, frontend, ingress, cluster-issuer
├── .github/workflows/
│   └── deploy.yml              # test → build 7 images → push to ECR → deploy → smoke-test
├── docker-compose.yml          # local dev: postgres, rabbitmq, pgadmin, all 6 backend services
└── internSTB.sln
```

---

## Local development

Requires Docker and the .NET 8 SDK (and Node 22+ if running the frontend outside Docker).

```bash
docker compose up -d
cd frontend && npm install && npm run dev
```

`docker compose` starts Postgres, RabbitMQ, pgAdmin, and all six backend services. Default local ports:

| Service | URL |
|---|---|
| Frontend (Vite dev server) | http://localhost:5173 |
| Gateway | http://localhost:5117 |
| Identity | http://localhost:5274/swagger |
| Internship | http://localhost:5141/swagger |
| Application | http://localhost:5075/swagger |
| Notification | http://localhost:5200 (no public API) |
| Recommendation | http://localhost:8000/docs |
| RabbitMQ management | http://localhost:15672 (guest/guest) |
| pgAdmin | http://localhost:5050 |

Each .NET service reads its config from `appsettings.json`, with `ConnectionStrings`, `Jwt`, `RabbitMq`, and (per service) `Aws`/`Cloudinary`/`SendGrid`/`Services` sections. None of these files contain committed secrets — real values are injected via environment variables (`__`-separated, e.g. `RabbitMq__Host`) in `docker-compose.yml`, sourced from a gitignored `.env`, and via Kubernetes Secrets in production.

---

## Deployment

Single AWS EC2 instance running k3s. Traefik (k3s's built-in Ingress controller) terminates TLS (cert-manager + Let's Encrypt) and routes external traffic on `internstb.houssein.app` by path: `/api/*` → Gateway, everything else → the frontend SPA (which handles its own client-side routing).

| Component | AWS service |
|---|---|
| Compute (k3s cluster) | EC2 (single node) |
| Database | RDS PostgreSQL, schema-per-service |
| CV file storage | S3 (public access blocked; served via 15-minute presigned URLs) |
| Container registry | ECR (one repo per service, 7 total including frontend) |
| Networking | Elastic IP, Security Groups |
| TLS | cert-manager + Let's Encrypt (HTTP-01 via Traefik) |
| Monitoring | Prometheus + Grafana (kube-prometheus-stack via Helm), cluster-internal only |

---

## CI/CD pipeline

`.github/workflows/deploy.yml` runs on every push to `main`:

```mermaid
flowchart LR
    Push(["git push main"]) --> Test["test\ndotnet test internSTB.sln"]
    Test --> Build["build-and-push\n7 Docker images → ECR,\ntagged with commit SHA"]
    Build --> Deploy["deploy\nSSH → refresh ECR pull secret →\nkubectl set image + rollout status\nfor all 7 deployments"]
    Deploy --> Smoke["smoke-test\nfrontend + gateway reachable,\nSendGrid + Cloudinary creds valid"]
```

If `smoke-test` fails on a push where application code didn't change, it means a third-party credential (SendGrid/Cloudinary) expired or was revoked, not that the deploy itself broke.

---

## Monitoring

Prometheus + Grafana (`kube-prometheus-stack`, installed via Helm) run in the `monitoring` namespace, scraping cluster/pod/node-level metrics — no custom application metrics are wired in yet. Grafana has no public route (deliberately, to avoid exposing an admin dashboard on the open internet); access it via SSH tunnel:

```bash
ssh -i <key>.pem -L 3000:localhost:3000 <user>@<ec2-host>
# on the box:
kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80
```

---

## Third-party services

| Service | Used for | Notes |
|---|---|---|
| **AWS S3** | CV storage | Private bucket; app stores the object key, generates a 15-minute presigned URL on every profile read |
| **Cloudinary** | Profile pictures, email header/banner images | Public `secure_url` returned on upload; profile pictures use a fixed `public_id` per intern so re-uploads overwrite instead of piling up |
| **SendGrid** | Transactional email | Password reset, application submitted/accepted/rejected (with reviewer feedback). Emails use a branded HTML template (logo, banner, styled CTA button) rather than plain text. Profile-update events are logged but no longer emailed (too frequent to be worth notifying on) |
| **Google Gemini API** | AI project ranking | Called by Recommendation.Service only, no persistence of prompts/responses |

---

## Security & configuration

- Real secrets (SendGrid/Cloudinary/AWS/DB keys) are never committed — local dev reads them from a gitignored `.env` via `docker-compose.yml`, production reads them from a Kubernetes `Secret` (`internstb-secrets`).
- Passwords are hashed (never stored in plaintext); password-reset tokens are hashed before storage, single-use, and expire after 30 minutes.
- `POST /api/auth/register` only ever creates Intern accounts — the backend rejects any other role (403). Department and Admin accounts have no self-registration path anywhere; they can only be created by an existing Admin via `POST /api/users` (Admin-only), surfaced in the frontend as "Créer un compte" on the Manage Accounts page.
- Suspended accounts (`IsActive = false`) are rejected at login with a clear message; an Admin cannot suspend their own account.

---

## Project status

- **Backend:** all 5 services + Gateway built, integration-tested locally, containerized, and deployed to AWS. Full flow (register → post project → build profile → upload CV/photo → apply → review with feedback → recommendations) verified end-to-end in production.
- **Frontend:** fully built and deployed — live at https://internstb.houssein.app, served by nginx behind the same Ingress/TLS as the API.
- **CI/CD:** working — `dotnet test` → build 7 images → deploy → post-deploy smoke test, on every push to `main`.
- **Monitoring:** Prometheus + Grafana live on the cluster.
- **TLS:** live via cert-manager + Let's Encrypt on `internstb.houssein.app`.
- **Localization:** frontend and outbound emails are fully in French.
- **Known gaps:** RabbitMQ has no persistent volume in k8s, so undelivered durable messages don't survive a pod restart; real unit/integration test coverage is minimal (CI runs `dotnet test` but most `.Tests` projects are still scaffolds).
