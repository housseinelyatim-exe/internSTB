# InternSTB — STB Internship Management Platform

Microservices-based internship management and matching platform for Société Tunisienne de Banque (STB). Departments post internship projects, interns build a profile and apply, an AI recommendation layer ranks open projects against each intern's profile, and admins oversee the whole system.

**Status:** Backend (5 services + gateway) fully built, containerized, and deployed to AWS with CI/CD and monitoring. Frontend not started. See [Project Status](#project-status).

---

## Actors & Roles

| Role | Capabilities |
|---|---|
| Admin | Manage all accounts, moderate projects/applications, global oversight |
| Department | Post/edit internship projects, review and decide on applications |
| Intern | Register, build profile + upload CV, view AI-ranked recommendations, apply, track application status |

---

## Architecture

Microservices, containerized with Docker, orchestrated with k3s (lightweight Kubernetes) on a single AWS EC2 instance. Synchronous traffic goes through a single API Gateway (YARP); services also communicate asynchronously via RabbitMQ + MassTransit.

| Service | Responsibility | Tech |
|---|---|---|
| **Identity.Service** | Registration/login, JWT issuance, roles (Admin/Department/Intern) | .NET 8 |
| **Internship.Service** | Departments post/manage internship projects | .NET 8 |
| **Application.Service** | Intern profile, CV upload (S3), applications, status workflow | .NET 8 |
| **Recommendation.Service** | Ranks open projects against an intern's profile using the Gemini API | Python (FastAPI) |
| **Notification.Service** | Event consumer only (no public API); sends emails via SendGrid | .NET 8 |
| **Gateway** | Single entry point; routes `/api/*` to the right service | .NET 8 (YARP) |

All .NET services follow the same layered structure: `*.Domain` → `*.Application` → `*.Infrastructure` → `*.API` (+ `*.Tests`). PostgreSQL runs as a single managed RDS instance with a separate schema per service.

### Async events (RabbitMQ + MassTransit)

| Event | Published by | Consumed by |
|---|---|---|
| `ProfileUpdated` | Application.Service | Recommendation.Service |
| `ProjectPosted` | Internship.Service | Recommendation.Service, Notification.Service |
| `ApplicationSubmitted` | Application.Service | Notification.Service |
| `ApplicationStatusChanged` | Application.Service | Notification.Service |

### Recommendation approach

Content-based matching, no model training: intern skills and each open project's required skills are sent to the **Gemini API**, which returns a ranked list of matches. Recommendation.Service also consumes `ProfileUpdated`/`ProjectPosted` events to keep its in-memory view current, and bootstraps open projects from Internship.Service on startup.

---

## API Endpoints

All routes below are reached through the Gateway (`/api/...`); the Gateway forwards paths unchanged to each service, which uses the same `/api/...` prefix internally.

| Method | Path | Service | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Identity | — |
| POST | `/api/auth/login` | Identity | — |
| GET | `/api/users/{id}` | Identity | (internal, no auth yet) |
| GET | `/api/internships` | Internship | — |
| GET | `/api/internships/{id}` | Internship | — |
| POST | `/api/internships` | Internship | Department |
| PUT | `/api/internships/{id}` | Internship | Department |
| DELETE | `/api/internships/{id}` | Internship | Department |
| GET | `/api/profile/me` | Application | Intern |
| PUT | `/api/profile/me` | Application | Intern |
| PUT | `/api/profile/me/cv` | Application | Intern (multipart file upload → S3, presigned URL returned) |
| POST | `/api/applications` | Application | Intern |
| GET | `/api/applications/mine` | Application | Intern |
| GET | `/api/applications` | Application | Department/Admin |
| PUT | `/api/applications/{id}/status` | Application | Department/Admin |
| GET | `/api/recommendations/for-me` | Recommendation | Intern |

---

## Repository Structure

```
internSTB/
├── src/
│   ├── Services/
│   │   ├── Identity/          (Identity.API/.Application/.Domain/.Infrastructure/.Tests)
│   │   ├── Internship/        (same layered structure)
│   │   ├── Application/       (same layered structure; includes intern profile + CV/S3)
│   │   ├── Notification/      (consumer/worker only, no public API)
│   │   └── Recommendation/    # Python FastAPI service
│   ├── ApiGateway/
│   │   └── Gateway.API/       # YARP reverse proxy
│   └── BuildingBlocks/
│       ├── EventBus/          # RabbitMQ + MassTransit event contracts
│       ├── Common/            # shared kernel
│       └── Observability/     # shared logging setup
├── k8s/base/                  # k8s manifests: rabbitmq, identity, internship, application,
│                               #   notification, recommendation, gateway, ingress
├── .github/workflows/
│   └── deploy.yml             # build all 6 images → ECR → deploy to k3s on every push to main
├── docker-compose.yml         # local dev: postgres, rabbitmq, pgadmin, all 6 services
└── internSTB.sln
```

---

## Local Development

Requires Docker and the .NET 8 SDK.

```bash
docker compose up -d
```

This starts Postgres, RabbitMQ, pgAdmin, and all six services. Default local ports:

| Service | URL |
|---|---|
| Gateway | http://localhost:5117 |
| Identity | http://localhost:5274/swagger |
| Internship | http://localhost:5141/swagger |
| Application | http://localhost:5075/swagger |
| Notification | http://localhost:5029 (no public API) |
| Recommendation | http://localhost:8000/docs |
| RabbitMQ management | http://localhost:15672 (guest/guest) |
| pgAdmin | http://localhost:5050 |

Each .NET service reads its config from `appsettings.json`, with `ConnectionStrings`, `Jwt`, `RabbitMq`, and (for Application/Notification) `Aws`/`SendGrid`/`Services` sections. None of these files contain committed secrets for production — real values are injected via environment variables (`__`-separated, e.g. `RabbitMq__Host`) in `docker-compose.yml` and via Kubernetes Secrets in production.

---

## Deployment

Single AWS EC2 instance running k3s. Traefik (k3s's built-in ingress controller) routes all external traffic to the Gateway, which then proxies to the internal services.

| Component | AWS Service |
|---|---|
| Compute (k3s cluster) | EC2 (single node) |
| Database | RDS PostgreSQL, schema-per-service |
| CV file storage | S3 (public access blocked; served via 15-minute presigned URLs) |
| Container registry | ECR (one repo per service) |
| Networking | Elastic IP, Security Groups |
| Monitoring | Prometheus + Grafana (kube-prometheus-stack via Helm), cluster-internal only |

### CI/CD

`.github/workflows/deploy.yml` runs on every push to `main`:
1. Builds all 6 Docker images in parallel, tagged with the commit SHA.
2. Pushes each to ECR.
3. SSHes into the EC2 node, refreshes the image-pull secret with a fresh ECR token, and runs `kubectl set image` + `kubectl rollout status` for all 6 deployments.

### Monitoring

Grafana has no public route (deliberately — it's an admin dashboard). Access it via SSH tunnel:

```bash
ssh -i <key>.pem -L 3000:localhost:3000 <user>@<ec2-host>
# on the box:
kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80
```

---

## Project Status

- **Backend:** all 5 services + Gateway built, integration-tested locally, containerized, and deployed to AWS. Full flow (register → post project → build profile → upload CV → apply → status change → recommendations) verified end-to-end in production.
- **CI/CD:** working, auto-builds and deploys on push to `main`.
- **Monitoring:** Prometheus + Grafana live on the cluster.
- **TLS:** not implemented — deprioritized given the deadline (requires a purchased domain, since Let's Encrypt does not issue certificates for bare IPs).
- **Frontend:** not started. Planned stack: React + Vite + TypeScript, Tailwind + shadcn/ui, React Query, React Hook Form + Zod, talking only to the Gateway.
