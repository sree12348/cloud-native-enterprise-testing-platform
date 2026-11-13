# Infrastructure Handoff – Docker, Jenkins, Prometheus, Grafana

**Owner:** Maurin  
**Covers tracker tasks:** 3 (Compose), 10 (Dockerfile), 13 (Jenkins pipeline), 15 (Prometheus), 16 (Grafana)

---

## 1. What was added

```text
cloud-native-enterprise-testing-platform/
├── docker-compose.yml                         # backend + Jenkins + Prometheus + Grafana
├── Jenkinsfile                                # CI/CD pipeline
├── .env.example                               # Grafana admin credentials template
├── docker/
│   └── backend/
│       ├── Dockerfile                         # multi-stage build, Java 21, non-root user
│       └── Dockerfile.dockerignore
├── jenkins/
│   ├── Dockerfile                             # Jenkins + Docker CLI + Node.js 22
│   └── plugins.txt
└── monitoring/
    ├── prometheus/
    │   └── prometheus.yml                     # scrapes backend:8080/actuator/prometheus
    └── grafana/
        ├── provisioning/
        │   ├── datasources/prometheus.yml     # Prometheus data source (auto)
        │   └── dashboards/dashboards.yml      # dashboard loader (auto)
        └── dashboards/
            └── testing-platform-dashboard.json
```

No backend or Playwright code was changed.

---

## 2. Services and ports

| Service | Container | URL on your machine | URL inside Docker network |
|---|---|---|---|
| Backend (Spring Boot) | `backend` | http://localhost:8080 | http://backend:8080 |
| Jenkins | `jenkins` | http://localhost:8081 | http://jenkins:8080 |
| Prometheus | `prometheus` | http://localhost:9090 | http://prometheus:9090 |
| Grafana | `grafana` | http://localhost:3000 | http://grafana:3000 |

All containers share the `platform-net` network, so they reach each other by **service name**, not `localhost`.

---

## 3. Run the platform

**Prerequisite:** Docker Desktop running (Windows/Mac) or Docker Engine (Linux).

From the repository root:

```bash
# 1. Create your local credentials file (first time only)
cp .env.example .env            # Windows PowerShell: copy .env.example .env
# edit .env and set GRAFANA_ADMIN_PASSWORD

# 2. Build and start everything (first build takes several minutes)
docker compose up -d --build

# 3. Check that all four containers are running
docker compose ps
```

### Verify each part

| Check | How | Expected |
|---|---|---|
| Backend | http://localhost:8080/api/platform | JSON with `"status": "Running"` |
| Health | http://localhost:8080/actuator/health | `{"status":"UP", ...}` |
| Prometheus target | http://localhost:9090 → Status → Target health | `testing-platform` is **UP** |
| Grafana | http://localhost:3000 (login from `.env`) → Dashboards → Testing Platform | Dashboard shows data |
| Playwright vs. container | `cd tests/playwright` then `npx playwright test` | `5 passed` (default URL `127.0.0.1:8080` hits the container) |

### Stop / reset

```bash
docker compose down        # stop, keep Jenkins/Grafana/Prometheus data
docker compose down -v     # stop and delete all data volumes (full reset)
```

---

## 4. Jenkins setup (one time)

1. Get the initial admin password:
   ```bash
   docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
   ```
2. Open http://localhost:8081, paste the password, choose **Install suggested plugins**, and create an admin user.
3. **New Item** → name `testing-platform-pipeline` → **Pipeline** → OK.
4. Under **Pipeline**:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: `https://github.com/sree12348/cloud-native-enterprise-testing-platform.git`
   - Credentials: only needed if the repository is private (GitHub username + personal access token)
   - Branch: `*/main` (or a feature branch while testing)
   - Script Path: `Jenkinsfile`
5. **Save** → **Build Now**. After the first run, Jenkins polls GitHub every 2 minutes and builds automatically on new commits.

### Pipeline stages

| Stage | What it does | Evidence |
|---|---|---|
| Checkout | Pulls the latest commit from GitHub | Commit shown in console log |
| Build & Unit Test | `./mvnw -B clean verify` in `backend/testing-platform` | JUnit results (Spring context test) |
| Build Docker Image | `docker compose build backend` | New `testing-platform-backend` image |
| Deploy | `docker compose up -d --no-deps backend` | Backend container recreated |
| Health Check | Waits up to 2 min for `http://backend:8080/actuator/health` = 200 | Console log |
| API Tests (Playwright) | `npm ci` + `npx playwright test` with `BASE_URL=http://backend:8080` | JUnit test results + archived HTML report |

A failing unit test, failed health check, or failed API test turns the build **red** and stops the pipeline.

---

## 5. Monitoring

**Prometheus** scrapes `backend:8080/actuator/prometheus` every 5 seconds (job `testing-platform`).

**Grafana dashboard – "Enterprise Testing Platform – Application Monitoring"** (loaded automatically):

| Row | Panels | Metrics used |
|---|---|---|
| Health | Application Status (UP/DOWN), Uptime, Total Requests (1h), Error Rate | `up`, `process_uptime_seconds`, `http_server_requests_seconds_count` |
| Traffic and Errors | Request Rate by Endpoint, Responses by HTTP Status | `http_server_requests_seconds_count` |
| Latency | Average and Max Response Time by Endpoint | `http_server_requests_seconds_sum/_count/_max` |
| JVM and System | Heap Memory, CPU Usage, Live Threads | `jvm_memory_used_bytes`, `process_cpu_usage`, `system_cpu_usage`, `jvm_threads_live_threads` |

All panels use metrics that Spring Boot Actuator + Micrometer expose by default. `/actuator/*` requests are excluded from traffic panels so Prometheus scrapes do not inflate the numbers. HTTP request metrics appear after the first API calls (for example, after a Playwright run).

---

## 6. Security notes (for the report)

- Backend container runs as a **non-root user** (`spring`, UID 1001) with only the JRE.
- Grafana: admin credentials come from `.env` (not committed); anonymous access and self sign-up are disabled.
- Jenkins: setup wizard and admin login are kept enabled.
- **Known limitation:** Jenkins runs as root with the host Docker socket mounted so it can build and redeploy containers. This is acceptable for a local demo but would be replaced in production (e.g., dedicated build agents or rootless builders).
- Prometheus and the Actuator endpoints are unauthenticated on the local network. If Spring Security is added, `/actuator/health` and `/actuator/prometheus` must stay accessible to Prometheus (or Prometheus must be given credentials).

---

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| Port already in use (8080/8081/3000/9090) | Stop the local `mvnw spring-boot:run` or other app using the port, then `docker compose up -d` |
| Prometheus target DOWN | `docker compose ps` → make sure `backend` is running; open http://localhost:8080/actuator/prometheus |
| Grafana shows "No data" | Wait 15–30 s; run the Playwright tests to generate HTTP traffic; check the time range (last 30 min) |
| Jenkins: `docker: permission denied` | Make sure the `jenkins` service has `user: root` and the socket volume in `docker-compose.yml` |
| Jenkins: `./mvnw: not found` or `bad interpreter` | `mvnw` must have LF line endings (already set in `backend/testing-platform/.gitattributes`) |
| Changed Grafana dashboard lost after restart | Export JSON from Grafana and replace `monitoring/grafana/dashboards/testing-platform-dashboard.json` |
