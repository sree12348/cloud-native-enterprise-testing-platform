# Cloud-Native Enterprise Testing Platform

An enterprise testing platform demonstrating automated API testing, CI/CD integration, containerized deployment, and application monitoring.

## 1. Project Overview

This project integrates backend development, automated testing, continuous integration and deployment, and infrastructure monitoring into one platform.

### Key Features
- Spring Boot REST API backend
- Global exception handling and API validation
- Playwright API automation using TypeScript
- Jenkins CI/CD pipeline
- Docker and Docker Compose deployment
- Prometheus metrics collection
- Grafana monitoring dashboards
- React and Vite frontend dashboard

## 2. Technology Stack

| Component | Technology |
|---|---|
| Backend | Java, Spring Boot |
| Frontend | React, TypeScript, Vite |
| API Automation | Playwright, TypeScript |
| Build Tool | Maven |
| CI/CD | Jenkins |
| Containerization | Docker, Docker Compose |
| Metrics | Prometheus |
| Monitoring | Grafana |
| Version Control | Git, GitHub |

## 3. Architecture

GitHub → Jenkins → Maven Build and Tests → Docker Build and Deployment → Health Check → Playwright API Tests

Prometheus collects application metrics, which are visualized through Grafana.

## 4. Application Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/hello` | Sample API |
| GET | `/api/platform` | Platform information |
| GET | `/actuator/health` | Application health |
| GET | `/actuator/prometheus` | Prometheus metrics |
| GET | `/invalid-endpoint` | Tests 404 exception handling |

## 5. Running the Project

### Start the platform

```bash
docker compose up --build -d
```

### Check running containers

```bash
docker compose ps
```

### Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open the frontend at `http://localhost:5174` if Vite selects that port.

## 6. Playwright API Tests

Navigate to the test directory:

```bash
cd tests/playwright
npm ci
npx playwright test
```

The automated test suite validates:
- Successful API responses
- Platform information
- Application health
- Prometheus metrics availability
- Invalid endpoint handling

**Latest verified result: 5 tests passed.**

## 7. CI/CD Pipeline

Jenkins automatically detects changes pushed to the configured GitHub branch and executes the pipeline.

Pipeline stages:
1. Checkout source code
2. Build and unit test using Maven
3. Build Docker image
4. Deploy backend
5. Verify application health
6. Execute Playwright API tests

**Latest verified Jenkins result: Build #4 — SUCCESS.**

## 8. Monitoring and Infrastructure

| Service | Local URL |
|---|---|
| Backend | http://localhost:8080 |
| Jenkins | http://localhost:8081 |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3000 |
| Frontend | http://localhost:5174 |

Prometheus scrapes backend metrics through the Spring Boot Actuator endpoint. Grafana visualizes application health, request metrics, JVM information, and performance indicators.

## 9. Repository Structure

```text
cloud-native-enterprise-testing-platform/
├── backend/
│   └── testing-platform/
├── frontend/
├── tests/
│   └── playwright/
├── docker-compose.yml
├── Jenkinsfile
└── README.md
```

## 10. Project Outcome

The project demonstrates an integrated workflow for building, testing, deploying, and monitoring an enterprise application using modern cloud-native and automation technologies.

It combines API automation, CI/CD, containerization, and observability into a unified platform.
