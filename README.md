# ResolveAI

## Intelligent Problem Tracking and Resolution System

### Academic Project
- Course: MSIT 3404 – DevOps
- Institution: Clark University
- Submission Date: December 8, 2026

## Project Overview

ResolveAI is an intelligent web-based application designed
to help users document problems, analyze their responses,
identify contributing factors, and receive recommendations
for improved problem resolution.

## Project Objectives

- Develop an interactive frontend application.
- Build a Python Flask backend.
- Integrate AI-powered incident analysis.
- Containerize the frontend and backend using Docker.
- Publish container images to Docker Hub.
- Deploy the application using Kubernetes and Minikube.
- Implement three backend replicas and four frontend replicas.
- Demonstrate service discovery, scalability, and self-healing.

## Technologies

- HTML, CSS, and JavaScript
- Python and Flask
- Nginx
- Docker and Docker Hub
- Kubernetes and Minikube
- Git and GitHub
- OpenAI Responses API with rule-based fallback

## Project Status

Completed academic implementation. ResolveAI includes a functional frontend, Flask backend, PostgreSQL persistence, Docker Compose orchestration, Docker Hub images, and a Kubernetes/Minikube deployment with service discovery and horizontal replicas.

## Architecture

The application follows a multi-tier architecture consisting
of a frontend presentation layer, a backend application
layer, and planned AI and persistent storage integrations.
## Artificial Intelligence Integration

ResolveAI integrates the OpenAI Responses API to provide
context-aware incident analysis.

### AI Capabilities

- Objective incident summarization
- Response assessment
- Potential contributing factor analysis
- Alternative response recommendations
- Prevention strategies
- Personalized action plans

### Analysis Modes

ResolveAI supports two operational modes:

1. OpenAI-powered analysis
2. Rule-based demonstration analysis

When AI is disabled or an external service failure occurs,
ResolveAI can use its rule-based demonstration engine.

AI safety refusals are not bypassed through fallback.

### Environment Configuration

Create a local backend/.env file using backend/.env.example
as a configuration template.

Supported configuration variables:

- RESOLVEAI_AI_ENABLED
- OPENAI_API_KEY
- OPENAI_MODEL

Never commit API credentials to source control.

### Security and Privacy

API credentials are maintained on the backend.

The application validates incident inputs and verifies
structured AI responses before displaying them.

This is an academic demonstration application.
Use fictional or anonymized incident information only.

### Automated Testing

Run the following command inside the backend directory:

    python -m unittest discover -v

AI-related tests use simulated API responses and do not
require paid AI access.
## Phase 5: PostgreSQL Integration and Centralized Incident Management

### 5.1 Objective

The objective of this phase was to extend ResolveAI into a database-driven incident management system capable of maintaining persistent incident records, structured artificial intelligence responses, resolution statuses, and historical information.

### 5.2 Database Architecture

PostgreSQL was selected as the relational database management system because of its support for structured data, transactions, integrity constraints, indexing, and JSONB storage.

The database was deployed using an official PostgreSQL Docker image and a persistent named volume. This configuration separates application data from the database container's writable filesystem and supports data persistence across application and container restarts.

### 5.3 Database Schema

A centralized incident table was designed to accommodate incident descriptions, user reactions, reported contributing factors, AI-generated recommendations, analysis metadata, resolution statuses, and resolution notes.

Universally unique identifiers were implemented as primary keys to support incident identification within a distributed application architecture. Database constraints were introduced to maintain valid incident categories, severity levels, and resolution statuses.

### 5.4 REST API and CRUD Operations

The Flask backend was extended with dedicated REST API endpoints supporting incident creation, retrieval, modification, and deletion.

Additional endpoints were implemented for keyword-based searching, category and severity filtering, resolution status management, and CSV report generation.

Parameterized SQL queries were used to reduce SQL injection risks and maintain separation between database commands and user-supplied information.

### 5.5 Artificial Intelligence Integration

The existing OpenAI-powered analysis engine was preserved and integrated with the database persistence layer. Incident analyses are stored in PostgreSQL using JSONB, together with their associated model information, processing duration, and analysis mode.

When incident descriptions are modified, the application regenerates the analysis to maintain consistency between reported information and recommendations.

### 5.6 Frontend Enhancement

The frontend was upgraded to provide a centralized incident management dashboard supporting incident searches, filtering, editing, deletion, resolution tracking, and report exports.

Dashboard analytics were extended to distinguish resolved and unresolved incidents while retaining previous AI analysis and severity statistics.

### 5.7 Reliability and Database Monitoring

A dedicated database health-check endpoint was introduced to distinguish backend service availability from database connectivity.

Database failure and recovery tests are conducted to evaluate application behavior when PostgreSQL is unavailable and to demonstrate the persistence of previously saved records.

### 5.8 Automated Testing

A separate PostgreSQL testing database was introduced to isolate automated testing from application records.

The testing suite evaluates CRUD functionality, database connectivity, record identification, filtering, resolution management, CSV export, and error handling. Artificial intelligence requests are disabled or mocked during these tests to prevent unnecessary external API charges.

### 5.9 Security and Limitations

Database credentials are maintained using private environment configuration files and excluded from public Git repositories and Docker build contexts.

The current implementation is intended for academic demonstration rather than production deployment. Additional authentication, authorization, encrypted database communication, database backups, concurrency controls, and high-availability mechanisms would be required for a production-grade incident management platform.

### 5.10 Conclusion

This phase establishes centralized persistent storage within the ResolveAI architecture. The integration prepares the application for multi-replica Kubernetes deployments by allowing backend instances to communicate with a shared database instead of maintaining independent incident records.
## PostgreSQL Database Integration

ResolveAI implements centralized persistent storage
using PostgreSQL and Psycopg 3.

### Incident Management Capabilities

- Universally unique incident identifiers (UUIDs)
- Persistent AI analysis records
- Create, Read, Update and Delete operations
- Keyword-based incident search
- Category, severity and status filtering
- Resolution status management
- Resolution notes
- CSV report export
- Database health monitoring
- Automated database integration testing

### Database Architecture

The application uses a shared PostgreSQL database
to support consistent incident records across
multiple backend application instances.

Structured AI responses are stored using PostgreSQL JSONB.

### Local Database Configuration

PostgreSQL runs in a Docker container using a
persistent named volume.

Private database credentials are stored in local
environment configuration files.

Configure the following backend environment variables:

- DB_HOST
- DB_PORT
- DB_NAME
- DB_USER
- DB_PASSWORD

Initialize the database from the backend directory:

    python database.py

### Database Testing

Database integration tests use a separate testing
database named resolveai_test.

Real AI requests are disabled during database testing.

### Current Limitations

ResolveAI is an academic demonstration application.
Authentication, authorization, production-grade database
security and database high availability are not yet
implemented.

Use fictional or anonymized incident data only.
## Docker Containerization and Deployment

ResolveAI implements a containerized multi-tier architecture consisting of an Nginx frontend, Python Flask backend, and PostgreSQL database.

### Container Architecture

| Service | Technology | Internal Port |
|---|---|---|
| Frontend | Nginx, HTML, CSS, JavaScript | 80 |
| Backend | Python 3.10, Flask, OpenAI | 5000 |
| Database | PostgreSQL 16 | 5432 |

The frontend implements an Nginx reverse proxy to forward REST API requests to the backend service. The backend communicates with PostgreSQL through a shared container network.

### Configuration

Create private `backend/.env` and `backend/.env.postgres` files using their corresponding example templates.

Configure matching database passwords in both files. OpenAI integration is optional and can be disabled for demonstration purposes.

The published Docker Hub images use the `jabolee` account:

```powershell
$env:DOCKERHUB_USERNAME = "jabolee"
```

### Persistent Storage

Create the required external database volume if it does not already exist:

```powershell
docker volume create resolveai-postgres-data
```

Never run two PostgreSQL server containers against the same data volume simultaneously.

### Deployment

Start PostgreSQL:

```powershell
docker compose up -d postgres
```

Confirm that PostgreSQL is accepting connections:

```powershell
docker compose exec postgres pg_isready -U resolveai -d resolveai
```

Initialize the database schema:

```powershell
docker compose run --rm --no-deps backend python database.py
```

Start the complete application:

```powershell
docker compose up -d
```

Access ResolveAI at:

http://127.0.0.1:8080

### Health Monitoring

- Frontend: `/health`
- Backend: `/api/health`
- Database: `/api/database/health`
- Application configuration: `/api/info`

### Docker Hub

The frontend and backend application images are published separately using `latest` and versioned release tags.

- Frontend: `jabolee/resolveai-frontend:4.0.0`
- Backend: `jabolee/resolveai-backend:4.0.0`

### Security

API keys and database credentials are excluded from Git repositories and Docker build contexts. Private configuration is injected at runtime.

Only the frontend web port is published by the Compose configuration.

ResolveAI is an academic demonstration application and does not currently implement production-grade authentication or authorization.

### Completed Deployment Scope

- Frontend development
- Flask REST API development
- OpenAI integration with rule-based fallback
- PostgreSQL persistence
- Docker containerization
- Docker Hub publication
- Docker Compose orchestration
- Kubernetes and Minikube deployment

## Kubernetes Deployment

The Kubernetes deployment is complete in the `resolveai` namespace:

- PostgreSQL Deployment with persistent storage and a ClusterIP Service.
- Backend Deployment with three replicas and a ClusterIP Service named `backend`.
- Frontend Deployment with four replicas and a NodePort Service named `frontend`.
- Nginx forwards `/api`, `/image`, and `/static/` requests to `http://backend:5000` through Kubernetes service discovery.
- Startup, readiness, and liveness probes verify application and database availability.
- Schema initialization runs as a Kubernetes Job using the backend image.

Apply the Kubernetes resources:

```powershell
kubectl apply -f kubernetes/postgres.yaml
kubectl apply -f kubernetes/schema-init.yaml
kubectl apply -f kubernetes/backend.yaml
kubectl apply -f kubernetes/node.yaml
kubectl apply -f kubernetes/services.yaml
```

Check the deployment:

```powershell
kubectl get pods,services -n resolveai
```

For local access through port forwarding:

```powershell
kubectl port-forward -n resolveai service/frontend 8080:80
```

Then open `http://127.0.0.1:8080`.

## Validation Results

- Docker Compose frontend, backend, and PostgreSQL services reached healthy status.
- Frontend, backend, and database health endpoints returned HTTP 200.
- Kubernetes backend service discovery was verified from a frontend pod using `http://backend:5000/api/health`.
- Thirty repeated health requests were distributed across all three backend replicas.
- The backend test suite completed successfully with 17 tests passing.

## Current Limitations

ResolveAI is an academic demonstration application. Authentication, authorization, production-grade secret management, encrypted database communication, automated backups, and high-availability database failover are outside the current scope. Use fictional or anonymized incident information only.

## Public Deployment with Render

The repository includes [render.yaml](./render.yaml), a Render Blueprint that connects the published Docker Hub frontend and backend images to a managed PostgreSQL database. The backend is configured with AI disabled by default for a safe public demonstration; an OpenAI API key can be added privately in the Render dashboard if AI analysis is enabled.

To publish the project:

1. Sign in to Render and choose **New → Blueprint**.
2. Connect the GitHub repository `Hallie-Jr/MSIT3404-ResolveAI-DevOps`.
3. Select the `main` branch and apply the Blueprint from `render.yaml`.
4. Wait for the `resolveai-db`, `backend`, and `frontend` services to become healthy.
5. Share the generated frontend `onrender.com` URL. It is the public application link; the backend remains connected privately through the `backend` service name.

Render deployment requires a Render account and may require selecting a paid PostgreSQL plan if the free database plan is unavailable in the account or region.
