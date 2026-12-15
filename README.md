# 🚀 DevPulse

> AI-Powered Uptime Monitoring, Incident Management & Website Health Analytics Platform

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.x-brightgreen)
![React](https://img.shields.io/badge/React-19-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)
![MySQL](https://img.shields.io/badge/MySQL-8.x-blue)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED)
![Gemini](https://img.shields.io/badge/AI-Google_Gemini-purple)

---

## 📖 Overview

**DevPulse** is a modern uptime monitoring and observability platform designed to monitor websites, APIs, and services in real time.

The platform continuously performs health checks, detects incidents, calculates uptime statistics, stores historical monitoring data, sends notifications, and leverages **Google Gemini AI** to provide intelligent root-cause analysis and recommendations.

Think of it as a lightweight combination of:

* UptimeRobot
* Better Stack
* Pingdom
* StatusCake

with built-in AI-powered diagnostics.

---

## ✨ Features

### 📡 Monitoring

* HTTP / HTTPS Monitoring
* API Monitoring
* Response Time Tracking
* Health Check Scheduling
* Status Code Tracking
* Historical Monitoring Records

### 🚨 Incident Management

* Automatic Incident Detection
* Open / Resolved Incidents
* Downtime Tracking
* Incident History

### 📊 Analytics

* Uptime Percentage Calculation
* Average Response Time
* Active Incident Metrics
* Dashboard Statistics
* Historical Trends

### 🤖 AI Insights

* AI Health Summaries
* Root Cause Analysis
* Failure Pattern Detection
* Performance Recommendations
* Latency Trend Analysis

### 📧 Notifications

* Incident Open Alerts
* Incident Recovery Alerts
* Email Notifications

### 🔐 Authentication

* JWT Authentication
* Refresh Tokens
* Google OAuth Login
* GitHub OAuth Login

---

# 🏗 System Architecture

```text
                 ┌───────────────┐
                 │ React Frontend│
                 └───────┬───────┘
                         │
                         ▼
                 ┌───────────────┐
                 │ Spring Boot   │
                 │ REST API      │
                 └───────┬───────┘
                         │
        ┌────────────────┼───────────────┐
        ▼                ▼               ▼

   MySQL DB       Scheduler Engine   Gemini AI

```

---

# 🛠 Tech Stack

## Frontend

* React
* TypeScript
* Vite
* TailwindCSS
* React Router
* Axios
* ShadCN UI
* Lucide Icons

## Backend

* Java 21
* Spring Boot
* Spring Security
* Spring Data JPA
* Spring Scheduler
* Spring AI
* JWT Authentication
* Java Mail Sender

## Database

* MySQL

## AI

* Google Gemini 3.5 Flash-Lite

## DevOps

* Docker
* Docker Hub

---

# 📂 Project Structure

## Backend

```text
backend
│
├── Controllers
├── Services
├── Repositories
├── Models
├── DTOs
├── Config
├── Security
├── Scheduler
├── Exceptions
└── Utils
```

---

## Frontend

```text
frontend
│
├── src
│   ├── api
│   ├── components
│   ├── pages
│   ├── layouts
│   ├── hooks
│   ├── routes
│   ├── types
│   ├── utils
│   └── assets
│
└── public
```

---

# 🔑 Environment Variables

Provide these variables to a standalone backend process or in the Render dashboard. For local development without Compose, you can also set them in the ignored `Devpulse/.devpulse-local.properties` file. Compose supplies the MySQL connection and frontend URLs from the settings described below.

```env
DB_URL=
DB_USERNAME=
DB_PASSWORD=

SMTP_USERNAME=
SMTP_PASSWORD=

JWT_SECRET=

GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

FRONTEND_URL=http://localhost:5173
FRONTEND_SUCCESS_URL=http://localhost:5173/auth/success
FRONTEND_FAILED_URL=http://localhost:5173/auth/failure
```

---

# ⚙ Spring Configuration

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}

spring.mail.username=${SMTP_USERNAME}
spring.mail.password=${SMTP_PASSWORD}

spring.security.jwt.secret=${JWT_SECRET}

spring.ai.google.genai.api-key=${GEMINI_API_KEY}

spring.security.oauth2.client.registration.google.client-id=${GOOGLE_CLIENT_ID}
spring.security.oauth2.client.registration.google.client-secret=${GOOGLE_CLIENT_SECRET}

spring.security.oauth2.client.registration.github.client-id=${GITHUB_CLIENT_ID}
spring.security.oauth2.client.registration.github.client-secret=${GITHUB_CLIENT_SECRET}
```

---

# 🐳 Docker setup

From the repository root, copy `.env.example` to `.env` and replace the example values for `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET`. Use a random JWT secret of at least 32 bytes.

```bash
cp .env.example .env
docker compose up --build -d --wait
docker compose ps
curl -f http://localhost:8080/actuator/health
curl -f http://localhost:5173/healthz
```

Open [DevPulse locally](http://localhost:5173). Compose starts MySQL 8.4 and waits for an authenticated database probe before starting Spring Boot. MySQL uses a named volume and has no published port. `docker compose down` stops the stack and retains the data. Password sign-in works without external credentials. Configure SMTP for email alerts, Gemini for AI Insights, and the OAuth clients for provider sign-in. Use `FRONTEND_PORT` and `BACKEND_PORT` in `.env` if the default host ports are occupied. Rebuild after changing the backend port because the frontend compiles the public API URL into the bundle.

Build either image independently from the repository root:

```bash
docker build -t devpulse-backend ./Devpulse
docker build --build-arg VITE_BACKEND_URL=http://localhost:8080 -t devpulse-frontend ./Frontend
```

### Deploy on Render

Create two Docker web services from this repository. Set each Root Directory to the value below and use `./Dockerfile` within that directory. Both services read Render's `PORT` at runtime.

| Service | Root Directory | HTTP health check |
| --- | --- | --- |
| Backend | `Devpulse` | `/actuator/health` |
| Frontend | `Frontend` | `/healthz` |

- **Database**. Use a managed MySQL 8 endpoint or a Render private MySQL service with a persistent disk. Set backend `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`. For a managed database with a public TLS endpoint, use the provider's TLS settings and a JDBC URL with `sslMode=VERIFY_IDENTITY` when supported by the provider's certificate chain. The backend accepts `DB_POOL_CONNECTION_TIMEOUT_MS` and defaults to 4000 ms.
- **Backend**. Set a random `JWT_SECRET`, `FRONTEND_URL` to the public frontend origin, and `FRONTEND_SUCCESS_URL` and `FRONTEND_FAILED_URL` to its `/auth/success` and `/auth/failure` URLs. Set `SPRING_SECURITY_JWT_COOKIE_SECURE=true` and `SERVER_SERVLET_SESSION_COOKIE_SECURE=true` on HTTPS. Supply the Google and GitHub client credentials and register the absolute HTTPS callbacks shown in the OAuth section below. Supply `GEMINI_API_KEY` for AI Insights and `SMTP_USERNAME` and `SMTP_PASSWORD` if your plan supports SMTP and you use email alerts.
- **Frontend**. Set `VITE_BACKEND_URL` to the public HTTPS backend origin. This is a build argument, so redeploy after changes. Use custom domains under the same site, such as `app.example.com` and `api.example.com`, for reliable OAuth and session cookies.

Keep database passwords, OAuth secrets, and API keys in backend runtime settings. The frontend build takes only the public API URL. [Render Docker deployments](https://render.com/docs/docker) · [Render health checks](https://render.com/docs/health-checks) · [MySQL on Render](https://render.com/docs/deploy-mysql)

### API errors

The API returns a JSON error containing `message`, `status`, `error`, and `timestamp`. Invalid form submissions can also include `fieldErrors` keyed by field name. A database connectivity failure returns HTTP 503. The frontend presents retryable network and service errors using the existing alerts and notifications.

---

# 🚀 Local Development

## Backend

```bash
mvn clean install
mvn spring-boot:run
```

Runs on:

```text
http://localhost:8080
```

---

## Frontend

```bash
npm ci
npm run dev
```

Runs on:

```text
http://localhost:5173
```

Vite proxies local API requests to port 8080 when `VITE_BACKEND_URL` is unset.
For a separately hosted frontend, set `VITE_BACKEND_URL` at build time and set
`SPRING_AUTH_APP_CORS_FRONTEND_URL` on the backend to the frontend origin.
Set `SPRING_APP_AUTH_FRONTEND_SUCCESS_URL` and `SPRING_APP_AUTH_FRONTEND_FAILURE_URL`
to the frontend's `/auth/success` and `/auth/failure` routes. OAuth and refresh
use an HTTP-only cookie. Cross-site HTTPS deployments require
`SPRING_SECURITY_JWT_COOKIE_SECURE=true` and `SPRING_SECURITY_JWT_COOKIE_SAME_SITE=None`.
Browsers that block third-party cookies require same-site hosting for these flows.
Register these exact **local** callback URLs with the corresponding providers:

| Provider | Authorized redirect URI |
| --- | --- |
| Google | `http://localhost:8080/login/oauth2/code/google` |
| GitHub | `http://localhost:8080/login/oauth2/code/github` |

For a hosted backend, register the public HTTPS callback URLs and set
`GOOGLE_REDIRECT_URI` and `GITHUB_REDIRECT_URI` to those exact URLs. Use the
same public backend origin for `VITE_BACKEND_URL`. Spring Security otherwise
derives the callback origin from the authorization request.

First-time Google sign-in requires a verified email, and first-time GitHub
sign-in requires a verified primary email. That email can be private on GitHub.
Existing OAuth accounts bind to the provider's stable account ID on their next
sign-in with the same provider and verified email. After that, a provider email
change does not create a new DevPulse account. Use the original sign-in method
for an address already registered with another provider or with a password.
Accounts created with an old `@github.local` placeholder need an administrator
to reconcile the account with the verified email before first binding.

The backend's default Hibernate schema update adds the nullable
`users.provider_subject` column and the unique `(provider, provider_subject)`
constraint. Apply the same schema changes before deployment if you manage
database migrations separately.

Monitoring accepts public HTTP and HTTPS destinations. Enter the final endpoint
URL directly when a service normally redirects.

---

## DevPulse keep-alive

GitHub Actions runs the keep-alive probe outside Spring Boot. It makes one request to `GET /actuator/health` and one TLS-verified MySQL connection that runs `SELECT 1` on a healthy cycle. The database probe runs even if the backend probe fails. Actuator exposes the aggregate status publicly and excludes SMTP from health polling.

### Deploy and enable

1. Confirm that the backend and database plans permit periodic health checks and that keeping the services warm fits their compute, request, and connection quotas. Use a supported connection endpoint reachable from GitHub-hosted runners. Keep existing network restrictions in place if your database requires private access.
2. Deploy the updated backend and confirm that its HTTPS `/actuator/health` URL responds with HTTP 200 and `{"status":"UP"}`. Put [the workflow](.github/workflows/keep-alive.yml) on the repository’s default branch.
3. Under **Settings → Secrets and variables → Actions**, add the repository variables and secrets below. Use a dedicated MySQL login with permission to connect over TLS. `SELECT 1` requires no table privileges or schema selection.
4. Under **Actions → DevPulse keep-alive**, select **Run workflow** and check the logs for `availability=up` from both probes. Then set `KEEP_ALIVE_ENABLED=true` to start scheduled checks. Remove the variable or set it to `false` to pause them.

| Repository variable | Default | Purpose |
| --- | --- | --- |
| `KEEP_ALIVE_ENABLED` | `false` | Enables scheduled probes. Manual runs are available independently. |
| `KEEP_ALIVE_INTERVAL_MINUTES` | `5` | Supported intervals are `5`, `15`, `30`, and `60`. |
| `KEEP_ALIVE_HEALTH_URL` | Required | Full backend URL, e.g. `https://api.example.com/actuator/health`. |
| `KEEP_ALIVE_HTTP_TIMEOUT_SECONDS` | `20` | Total HTTP attempt timeout, from `1` to `30` seconds. |
| `KEEP_ALIVE_DB_TIMEOUT_SECONDS` | `5` | Total MySQL attempt timeout, from `1` to `10` seconds. |
| `KEEP_ALIVE_DB_PORT` | `3306` | Port of the MySQL endpoint. |
| `KEEP_ALIVE_RETRIES` | `2` | Additional attempts per probe, from `0` to `2`. |

| Repository secret | Purpose |
| --- | --- |
| `KEEP_ALIVE_DB_HOST` | MySQL hostname as shown on the server certificate. |
| `KEEP_ALIVE_DB_USER` | Dedicated MySQL username. |
| `KEEP_ALIVE_DB_PASSWORD` | Password for that username. |
| `KEEP_ALIVE_DB_CA_PEM` | Provider CA certificate or bundle in PEM format when the runner’s system CA bundle does not trust the database certificate. |

Cron runs on UTC slots offset two minutes from the hour. GitHub declares the slots in the workflow and evaluates the interval variable before allocating a runner. A concurrency group allows one probe job at a time and retains at most one pending job. Failed attempts log a reason and response time. Transient failures can retry after one and two seconds. The probe skips HTTP retries for that run when the server returns HTTP 429 or supplies a `Retry-After` header. The job fails when either probe is unavailable. To run a single check outside GitHub, export the same probe variables and secrets and run `python3 scripts/keep_alive.py` with Python 3, curl 8.4+, and the MySQL 8 client available.

At five minutes, budget up to 288 jobs per day plus any manual runs. Standard GitHub-hosted runners are free for public repositories. Private repositories draw from their Actions allowance. GitHub can delay or drop scheduled runs and can disable schedules in public repositories after 60 days without repository activity. Use a cadence that fits both hosting plans and GitHub usage limits. [GitHub schedules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) · [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) · [GitHub Actions terms](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features#actions)

---

# 📡 API Endpoints

## Authentication

```http
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
```

---

## User

```http
GET  /api/users/me
GET  /api/me
```

---

## Monitors

```http
GET    /api/monitors
GET    /api/monitors/{id}
POST   /api/monitors
PUT    /api/monitors/{id}
DELETE /api/monitors/{id}
```

---

## Monitor Checks

```http
GET    /api/monitors/{id}/history
GET    /api/monitor-checks/{id}/uptime
POST   /api/monitor-checks/{id}
```

---

## Dashboard

```http
GET /api/dashboard
```

---

## Incidents

```http
GET /api/incidents
```

---

## AI Insights

```http
POST /api/ai/monitors/{monitorId}
```

---

# 📊 Dashboard Metrics

The dashboard provides:

* Total Monitors
* Healthy Monitors
* Down Monitors
* Active Incidents
* Overall Uptime
* Average Response Time
* Recent Checks
* Incident Statistics

---

# 🤖 AI-Powered Insights

DevPulse integrates with **Google Gemini** to analyze monitoring history and generate:

* Service Health Summary
* Root Cause Analysis
* Failure Detection
* Performance Suggestions
* Stability Recommendations

Example:

```json
{
  "summary": "...",
  "possibleCause": "...",
  "recommendation": "..."
}
```

---

# 🔒 Security

* JWT Authentication
* BCrypt Password Encryption
* Refresh Tokens
* OAuth2 Login
* Protected APIs
* CORS Protection
* Secure Cookie Support

---

# 📧 Email Alerts

The system can automatically send:

* Monitor Down Alerts
* Monitor Recovery Alerts
* Incident Notifications

---

# 📈 Future Enhancements

* Status Pages
* Slack Notifications
* Discord Notifications
* Telegram Alerts
* Team Workspaces
* Custom Domains
* Kubernetes Monitoring
* WebSocket Live Updates

---

# 👨‍💻 Author

**Ketan Goyal**

DevPulse is a full-stack monitoring platform built using Spring Boot, React, MySQL, Docker and Google Gemini AI.

---

⭐ If you find this project useful, consider giving it a star.
