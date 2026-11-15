# Infrastructure notes (Maurin)

Docker, Jenkins, Prometheus and Grafana setup for the project.

## Files

```
docker-compose.yml                  all 4 services
Jenkinsfile                         CI/CD pipeline
.env.example                        grafana login (copy to .env)
docker/backend/Dockerfile           backend image
jenkins/Dockerfile                  jenkins + docker cli + node
jenkins/plugins.txt                 jenkins plugins
monitoring/prometheus/prometheus.yml
monitoring/grafana/provisioning/    data source + dashboard loader
monitoring/grafana/dashboards/      dashboard json
```

I did not change any backend or test code.

## Ports

| Service    | On my machine          | Inside docker network  |
|------------|------------------------|------------------------|
| backend    | http://localhost:8080  | http://backend:8080    |
| jenkins    | http://localhost:8081  | http://jenkins:8080    |
| prometheus | http://localhost:9090  | http://prometheus:9090 |
| grafana    | http://localhost:3000  | http://grafana:3000    |

Containers talk to each other by service name, not localhost.

## Run it

Docker Desktop needs to be running.

```
copy .env.example .env      (then set the grafana password)
docker compose up -d --build
docker compose ps
```

Check:
- http://localhost:8080/api/platform returns JSON
- http://localhost:9090/targets shows testing-platform UP
- http://localhost:3000 -> Dashboards -> Testing Platform

Stop with `docker compose down` (add `-v` to delete all data).

## Jenkins setup

1. Get the admin password:
   `docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword`
2. Open http://localhost:8081, install suggested plugins, create admin user.
3. New Item -> Pipeline -> "Pipeline script from SCM"
   - Git, repo URL of this project
   - credentials: GitHub username + personal access token (repo is private)
   - branch: */maurin-infrastructure (or */main later)
   - script path: Jenkinsfile
4. Build Now. After the first run it polls GitHub every 2 min.

Pipeline stages: Checkout -> Build & Unit Test (mvnw verify) -> Build Docker Image ->
Deploy (only the backend container) -> Health Check (/actuator/health) ->
API Tests (Playwright with BASE_URL=http://backend:8080).

## Monitoring

Prometheus scrapes backend:8080/actuator/prometheus every 5s.
Grafana loads the data source and the dashboard automatically. The dashboard has
health (up, uptime, requests, error rate), traffic by endpoint and status code,
latency, and JVM/CPU panels. /actuator calls are filtered out of the traffic panels.

## Security notes

- backend container runs as non-root user (uid 1001)
- github token stored in jenkins credentials, not in code
- grafana password in .env, not committed; no anonymous access or sign-up
- limitation: jenkins runs as root with the docker socket (fine for local demo only)
- limitation: actuator/prometheus endpoints have no auth

## Problems I hit

- Port already in use -> stop whatever else is on 8080/8081/3000/9090
- Prometheus target DOWN -> check `docker compose ps`, backend must be running
- Grafana "No data" -> send some requests or run the playwright tests, wait ~30s
- Jenkins git error "Password authentication is not supported" -> use a personal access token
- docker-compose.yml indentation errors -> run `docker compose config -q` to check
