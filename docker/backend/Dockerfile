# syntax=docker/dockerfile:1
# Backend image for backend/testing-platform (Spring Boot, Java 21).
# Build context: backend/testing-platform (set in docker-compose.yml).

# ---- Stage 1: build the JAR with Maven ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
# The cache mount keeps downloaded dependencies between builds.
RUN --mount=type=cache,target=/root/.m2 mvn -B -DskipTests package

# ---- Stage 2: small runtime image with only the JRE and the JAR ----
FROM eclipse-temurin:21-jre
WORKDIR /app
# Run as a non-root user.
RUN useradd --system --uid 1001 spring
COPY --from=build /app/target/*.jar app.jar
USER spring
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
