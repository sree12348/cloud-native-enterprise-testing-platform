# Backend Handoff – Cloud-Native Enterprise Testing and Monitoring Platform

## 1. Project Overview

This document provides the backend implementation details and integration instructions for the Cloud-Native Enterprise Testing and Monitoring Platform.

**Backend technology stack:**
- Java 21
- Spring Boot
- Maven
- Spring Boot Actuator
- Micrometer Prometheus Registry

**API testing:**
- Playwright
- TypeScript
- Node.js

**Backend owner:** Sreelakshmi

**Infrastructure and CI/CD owner:** Maurin

---

## 2. Project Structure

The backend and Playwright test files are organized as follows:

```text
cloud-native-enterprise-testing-platform/
│
├── backend/
│   └── testing-platform/
│       ├── src/
│       │   ├── main/
│       │   │   ├── java/
│       │   │   │   └── testing_platform/
│       │   │   │       ├── TestingPlatformApplication.java
│       │   │   │       ├── HelloController.java
│       │   │   │       ├── PlatformController.java
│       │   │   │       └── GlobalExceptionHandler.java
│       │   │   └── resources/
│       │   │       └── application.properties
│       │   └── test/
│       └── pom.xml
│
├── tests/
│   └── playwright/
│       ├── api-tests/
│       │   └── platform-api.spec.ts
│       ├── playwright.config.ts
│       ├── package.json
│       └── package-lock.json
│
├── docker/
├── jenkins/
├── monitoring/
│   ├── prometheus/
│   └── grafana/
│
└── docs/
    └── backend-handoff.md
```

---

## 3. Backend Setup and Execution

### Prerequisites

- Java 21
- Maven Wrapper (included in the backend project)

### Navigate to the backend directory

```bash
cd backend/testing-platform
```

### Build the application

```bash
./mvnw clean install
```

### Run the application

```bash
./mvnw spring-boot:run
```

The application starts on:

```text
http://localhost:8080
```

Keep the backend application running while executing API tests.

---

## 4. REST API Endpoints

The backend currently exposes the following endpoints.

| Method | Endpoint | Purpose | Expected Status |
|---|---|---|---|
| GET | `/hello` | Basic application greeting | 200 |
| GET | `/api/platform` | Platform information | 200 |
| GET | `/actuator/health` | Application health | 200 |
| GET | `/actuator/prometheus` | Prometheus metrics | 200 |
| GET | `/invalid-endpoint` | Negative API test | 404 |

### 4.1 GET /hello

Returns a basic greeting message.

Example response:

```text
Hello! Welcome to the Enterprise Testing Platform.
```

### 4.2 GET /api/platform

Returns platform information in JSON format.

Example response:

```json
{
  "projectName": "Enterprise Testing Platform",
  "status": "Running",
  "version": "1.0",
  "message": "Application is working successfully"
}
```

### 4.3 GET /actuator/health

Returns the application health status.

Example response:

```json
{
  "status": "UP"
}
```

### 4.4 GET /actuator/prometheus

Exposes application metrics in Prometheus-compatible format.

The endpoint provides metrics such as JVM-related measurements and other available application metrics.

Example metric names include:

```text
jvm_memory_used_bytes
jvm_threads_live_threads
```

### 4.5 Invalid endpoint handling

Requests to endpoints that do not exist return HTTP 404.

Example:

```http
GET /invalid-endpoint
```

Example response:

```json
{
  "error": "Not Found",
  "message": "The requested endpoint was not found",
  "status": 404,
  "timestamp": "2026-11-10T10:43:02"
}
```

The timestamp is generated dynamically.

---

## 5. Global Exception Handling

Global exception handling is implemented using Spring Boot's `@RestControllerAdvice`.

Implementation file:

```text
backend/testing-platform/src/main/java/testing_platform/GlobalExceptionHandler.java
```

The exception handler provides consistent JSON error responses.

**Implemented behavior:**

- `NoResourceFoundException` is handled separately and returns HTTP 404.
- Unexpected exceptions are handled by the generic exception handler and return HTTP 500.
- Internal exception details are not exposed in the response.

Example unexpected error response:

```json
{
  "timestamp": "2026-11-10T10:41:10",
  "status": 500,
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```

This provides consistent error handling across the REST API.

---

## 6. Actuator and Prometheus Configuration

The following dependencies are included in the backend project:

- Spring Boot Actuator
- Micrometer Prometheus Registry

Configuration in `application.properties`:

```properties
spring.application.name=testing-platform

management.endpoints.web.exposure.include=health,prometheus

management.endpoint.health.show-details=always
```

The following endpoints are exposed:

- `/actuator/health`
- `/actuator/prometheus`

Maurin can configure Prometheus to scrape the backend metrics endpoint during infrastructure integration.

---

## 7. Playwright API Automation

Playwright with TypeScript is used to validate the backend REST APIs.

Test file:

```text
tests/playwright/api-tests/platform-api.spec.ts
```

### Current test coverage

The test suite contains five API tests:

| Test | Validation |
|---|---|
| GET /hello | HTTP 200 and non-empty response |
| GET /api/platform | HTTP 200 and expected JSON fields |
| GET /actuator/health | HTTP 200 and status UP |
| GET /actuator/prometheus | HTTP 200 and JVM metrics |
| GET invalid endpoint | HTTP 404 and expected JSON error response |

### Install dependencies

From the Playwright directory:

```bash
cd tests/playwright
npm install
```

### Execute tests

```bash
npx playwright test
```

Expected result:

```text
5 passed
```

The current test suite has been executed successfully with all five tests passing.

---

## 8. Configurable Playwright Base URL

The Playwright configuration supports a configurable backend URL through the `BASE_URL` environment variable.

Configuration file:

```text
tests/playwright/playwright.config.ts
```

Current configuration:

```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './api-tests',
  fullyParallel: true,
  reporter: 'list',

  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8080',
  },
});
```

### Default local execution

```bash
npx playwright test
```

When `BASE_URL` is not provided, Playwright uses:

```text
http://127.0.0.1:8080
```

### Execution with a custom URL

```bash
BASE_URL=http://127.0.0.1:8080 npx playwright test
```

### Jenkins and Docker integration

For Jenkins or Docker integration, configure `BASE_URL` to point to the running backend service.

For example, when the backend and test runner communicate through Docker Compose, use the backend's Compose service name and container port rather than `localhost`.

The exact service URL should be agreed upon during integration with Maurin.

No changes to the existing Playwright test files are required when changing the base URL.

---

## 9. Integration Notes for Maurin

The following details are provided for Docker, Jenkins, Prometheus, and Grafana integration.

### Backend information

| Configuration | Value |
|---|---|
| Backend directory | `backend/testing-platform` |
| Java version | 21 |
| Build command | `./mvnw clean install` |
| Run command | `./mvnw spring-boot:run` |
| Default port | 8080 |
| Health endpoint | `/actuator/health` |
| Metrics endpoint | `/actuator/prometheus` |

### Playwright information

| Configuration | Value |
|---|---|
| Test directory | `tests/playwright` |
| Test file | `api-tests/platform-api.spec.ts` |
| Test command | `npx playwright test