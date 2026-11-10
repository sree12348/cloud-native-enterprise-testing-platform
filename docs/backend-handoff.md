# Backend Handoff – Cloud-Native Enterprise Testing Platform

## 1. Backend Overview

- Framework: Spring Boot
- Language: Java 21
- Build tool: Maven
- Backend location: `backend/testing-platform`
- Application port: `8080`

## 2. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/hello` | Basic API smoke test |
| GET | `/api/platform` | Returns platform information |
| GET | `/actuator/health` | Application health status |
| GET | `/actuator/prometheus` | Prometheus metrics |

## 3. Run the Backend

From the repository root:

```bash
cd backend/testing-platform
./mvnw spring-boot:run
```

Application URL:

`http://localhost:8080`

## 4. Run Playwright API Tests

Open another terminal:

```bash
cd tests/playwright
npm install
npx playwright test
```

The current test suite covers all four endpoints.

Latest local test result: **4 passed**.

## 5. Monitoring Configuration

Spring Boot Actuator and Micrometer Prometheus registry are configured.

Exposed endpoints:

- `/actuator/health`
- `/actuator/prometheus`

## 6. Integration Notes for Maurin

- Backend runs on port 8080.
- Docker Compose should make the backend accessible to the Prometheus service.
- Prometheus should scrape `/actuator/prometheus`.
- Grafana can use Prometheus as its data source.
- Jenkins should execute the Playwright tests as part of the CI pipeline.
- Playwright tests currently use `http://127.0.0.1:8080` as the base URL. This will need to be adjusted for container-based execution if necessary.

## 7. GitHub

Branch: `sreelakshmi-backend`

Backend and Playwright implementation have been pushed to GitHub.

## 8. Global Exception Handling

The backend includes a centralized exception handler implemented in `GlobalExceptionHandler.java` using Spring's `@RestControllerAdvice`.

When an unexpected exception occurs, the handler returns an HTTP 500 Internal Server Error response in JSON format.

**Example error response:**

```json
{
  "timestamp": "2026-11-10T10:29:30.799427",
  "status": 500,
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```

**Implementation notes:**

- Unexpected exceptions are handled centrally.
- Error responses follow a consistent JSON structure.
- Internal exception details are not exposed to API clients.
- The temporary `/test-error` endpoint used for verification has been removed.
