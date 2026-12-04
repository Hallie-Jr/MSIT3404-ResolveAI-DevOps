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
- OpenAI API (planned)

## Project Status

Development environment initialization.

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
