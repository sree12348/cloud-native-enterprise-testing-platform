pipeline {
    agent any

    triggers {
        // check github for new commits every 2 min
        pollSCM('H/2 * * * *')
    }

    options {
        buildDiscarder(logRotator(numToKeepStr: '20'))
        disableConcurrentBuilds()
    }

    environment {
        BACKEND_DIR = 'backend/testing-platform'
        TESTS_DIR   = 'tests/playwright'
        // inside the docker network the app is "backend", not localhost
        BASE_URL    = 'http://backend:8080'
        HEALTH_URL  = 'http://backend:8080/actuator/health'
        PLAYWRIGHT_JUNIT_OUTPUT_FILE = 'results/junit.xml'
        PLAYWRIGHT_JUNIT_OUTPUT_NAME = 'results/junit.xml'
        PLAYWRIGHT_HTML_OPEN = 'never'
        CI = 'true'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
                sh 'git log -1 --oneline'
            }
        }

        stage('Build & Unit Test') {
            steps {
                dir("${BACKEND_DIR}") {
                    sh 'chmod +x mvnw'
                    sh './mvnw -B clean verify'
                }
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: "${BACKEND_DIR}/target/surefire-reports/*.xml"
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                sh 'docker compose build backend'
            }
        }

        stage('Deploy') {
            steps {
                // only restart the backend, leave jenkins/prometheus/grafana running
                sh 'docker compose up -d --no-deps backend'
            }
        }

        stage('Health Check') {
            steps {
                // wait up to 2 min for the app to come up
                timeout(time: 2, unit: 'MINUTES') {
                    waitUntil(initialRecurrencePeriod: 3000) {
                        script {
                            def code = sh(script: "curl -s -o /dev/null -w '%{http_code}' ${HEALTH_URL} || true",
                                          returnStdout: true).trim()
                            echo "health check: HTTP ${code}"
                            return code == '200'
                        }
                    }
                }
            }
        }

        stage('API Tests (Playwright)') {
            steps {
                dir("${TESTS_DIR}") {
                    sh 'npm ci'
                    sh 'npx playwright test --reporter=list,junit,html'
                }
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: "${TESTS_DIR}/results/junit.xml"
                    archiveArtifacts allowEmptyArchive: true, artifacts: "${TESTS_DIR}/playwright-report/**"
                }
            }
        }
    }

    post {
        success {
            echo 'Build passed'
        }
        failure {
            echo 'Build failed - check the red stage'
        }
    }
}
