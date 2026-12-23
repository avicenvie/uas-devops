# Fullstack CarbonQuest (DevOps)

Monorepo fullstack CarbonQuest (Vue + Express/Prisma + PostgreSQL).

## Struktur Folder (Pembagian Tim)

| Path | Pemilik | Keterangan |
|---|---|---|
| `carbonquest-api/` | Anggota 1 | Backend Express + Prisma + multi-stage `Dockerfile` |
| `carbonquest-web/` | Anggota 1 | Frontend Vue + Nginx + multi-stage `Dockerfile` |
| `docker-compose.yml` & `.github/workflows/` | Anggota 2 | Orkestrasi Docker Compose & CI/CD build/push |
| `k8s/` | Anggota 3 | Manifest Kubernetes (`myapp`, `monitoring`, `argocd`) & GitOps |
| `ansible/` | Anggota 4 | Playbook provisioning VM (Docker, Minikube, kubectl, Helm) |
| Helm `kube-prometheus-stack` | Anggota 5 & 6 | Scrape `GET /metrics` backend & dashboard Grafana |

## Kontrak Service & Environment

- **Backend (`carbonquest-api`)**:
  - Port: `4000`
  - Health check: `GET /api/health`
  - Prometheus metrics: `GET /metrics` (`http_requests_total`, `http_request_duration_seconds`, default Node metrics)
  - Env wajib:
    - `DATABASE_URL` — contoh: `postgresql://carbonquest:secret@db:5432/carbonquest_db?schema=public`
    - `JWT_SECRET` — **minimal 32 karakter**
    - `PORT` (opsional, default `4000`)
- **Frontend (`carbonquest-web`)**:
  - Port: `80` (Nginx)
  - Build arg: `VITE_API_URL` (default `http://localhost:4000`)
- **Database**:
  - Image: `postgres:16-alpine`, port `5432`
