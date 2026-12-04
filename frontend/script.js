/* ==========================================
   RESOLVEAI - FRONTEND APPLICATION LOGIC
   Version 1.0 - Local Demonstration
   ========================================== */

// Storage keys

const STORAGE_KEY = "resolveai_incidents_v1";
const THEME_KEY = "resolveai_theme";
// Backend API configuration

const API_BASE =
    window.location.protocol === "file:" ||
    window.location.port === "5500"
        ? "http://127.0.0.1:5000"
        : window.location.origin;
        // Request intelligent analysis from Flask backend

async function requestBackendAnalysis(incident) {

    const response = await fetch(
        API_BASE + "/api/analyze",
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(incident),

            signal: AbortSignal.timeout(45000)
        }
    );

    if (!response.ok) {
        throw new Error(
            "Backend request failed: " + response.status
        );
    }

    let result;

try {
    result = await response.json();
} catch (error) {
    throw new Error(
        "The server returned an unexpected response."
    );
}

    if (!result.analysis) {
        throw new Error("Invalid analysis response.");
    }

    return result;
}
// Handle incident form submission
// Control the AI loading interface

let previousAnalysisVisible = false;

function setAILoading(isLoading) {

    const loadingPanel =
        document.getElementById("ai-loading");

    const emptyPanel =
        document.getElementById("empty-analysis");

    const resultPanel =
        document.getElementById("analysis-result");

    const analyzeButton =
        document.getElementById("analyze-button");

    loadingPanel.hidden = !isLoading;

    if (isLoading) {

        previousAnalysisVisible = !resultPanel.hidden;

        emptyPanel.hidden = true;
        resultPanel.hidden = true;

        analyzeButton.textContent = "Analyzing...";

    } else {

        resultPanel.hidden = !previousAnalysisVisible;

        emptyPanel.hidden = previousAnalysisVisible;

        analyzeButton.textContent = "Analyze Incident";
    }
}

// Connect JavaScript to HTML elements

const form = document.getElementById("incident-form");
const formStatus = document.getElementById("form-status");

const incidentList = document.getElementById("incident-list");
const categoryChart = document.getElementById("category-chart");

const themeToggle = document.getElementById("theme-toggle");
const clearHistory = document.getElementById("clear-history");

const categories = [
    "Workplace",
    "Academic",
    "Communication",
    "Relationship",
    "Personal",
    "Technical",
    "Other"
];

// Load previously saved incidents

function loadIncidents() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const records = saved ? JSON.parse(saved) : [];

        return Array.isArray(records) ? records : [];
    } catch (error) {
        console.error("Unable to load incidents:", error);
        return [];
    }
}

let incidents = loadIncidents();

// Save incidents in the browser

function saveIncidents() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(incidents)
        );

        return true;

    } catch (error) {
        console.error("Unable to save incidents:", error);

        return false;
    }
}

// Generate a preliminary demonstration review.
// This uses predefined rules, not artificial intelligence.

function generateAnalysis(incident) {

    const recommendations = {

        Workplace:
            "Discuss the situation professionally, clarify responsibilities, and agree on practical next steps.",

        Academic:
            "Identify the misunderstanding, review expectations, and ask an instructor or teammate for clarification.",

        Communication:
            "Ask clarifying questions, listen actively, and confirm your understanding before responding.",

        Relationship:
            "Express your concerns respectfully, consider the other person's perspective, and maintain appropriate boundaries.",

        Personal:
            "Consider your available options and choose a response that supports your safety, wellbeing, and long-term goals.",

        Technical:
            "Reproduce the issue, review available logs, identify possible causes, and test a solution systematically.",

        Other:
            "Gather more information, consider different perspectives, and evaluate possible solutions before acting."
    };

    const preventionStrategies = {

        Workplace:
            "Establish clear responsibilities, communicate expectations, and document important decisions.",

        Academic:
            "Plan ahead, clarify assignment expectations, and communicate potential difficulties early.",

        Communication:
            "Confirm important information, avoid assumptions, and provide opportunities for feedback.",

        Relationship:
            "Communicate expectations and boundaries clearly, and address misunderstandings early when safe.",

        Personal:
            "Identify recurring triggers and develop practical strategies for managing similar situations.",

        Technical:
            "Document changes, introduce preventive checks, and monitor the system for recurring failures.",

        Other:
            "Document lessons learned and create a practical plan to reduce the likelihood of recurrence."
    };

    return {

        summary:
            "The reported incident, \"" +
            incident.title +
            "\", concerns the " +
            incident.category.toLowerCase() +
            " category and was rated " +
            incident.severity.toLowerCase() +
            " severity by the user.\n\n" +
            "Reported situation: " +
            incident.whatHappened,

        reaction:
            "Reported response: " +
            incident.reaction +
            "\n\nConsider whether this response achieved " +
            "your intended outcome and what alternatives " +
            "might have been available.",

        cause:
            incident.cause +
            "\n\nThis is the user's reported explanation, " +
            "not an independently verified root cause.",

        recommendation:
            recommendations[incident.category] ||
            recommendations.Other,

        prevention:
            preventionStrategies[incident.category] ||
            preventionStrategies.Other
    };
}

// Handle incident form submission

form.addEventListener("submit", async function (event) {

    // Prevent the browser from refreshing automatically

    event.preventDefault();

    // Collect information from the form

    const incident = {

        title:
            document.getElementById("incident-title").value.trim(),

        category:
            document.getElementById("category").value,

        severity:
            document.getElementById("severity").value,

        whatHappened:
            document.getElementById("what-happened").value.trim(),

        reaction:
            document.getElementById("reaction").value.trim(),

        cause:
            document.getElementById("cause").value.trim(),

        createdAt:
            new Date().toISOString()
    };

    // Reject empty or whitespace-only inputs

    if (
        !incident.title ||
        !incident.category ||
        !incident.severity ||
        !incident.whatHappened ||
        !incident.reaction ||
        !incident.cause
    ) {
        formStatus.textContent =
            "Please complete all required fields.";

        return;
    }

    // Generate the demonstration analysis

    // Request AI-powered analysis from the backend

const submitButton = form.querySelector(
    'button[type="submit"]'
);

if (submitButton) {
    submitButton.disabled = true;
}

formStatus.textContent =
    "ResolveAI is analyzing your incident. Please wait...";

setAILoading(true);

try {

    const result = await requestBackendAnalysis(incident);

    incident.analysis = result.analysis;
    incident.analysisMode = result.mode;
    incident.aiModel = result.model;
    incident.processingMs = result.processing_ms;
    incident.backendInstance = result.instance;
    incident.analysisWarning = result.warning || null;

    console.log("Backend analysis:", result.mode);

} catch (error) {

    console.error("Backend connection failed:", error);

    // Local fallback for application resilience

    incident.analysis = generateAnalysis(incident);
    incident.analysisMode = "frontend-rules";
    incident.aiModel = null;
    incident.processingMs = null;
    incident.backendInstance = null;
    incident.analysisWarning =
        "Backend unavailable. Local demonstration used.";

} finally {

    setAILoading(false);

    if (submitButton) {
        submitButton.disabled = false;
    }
}

    // Add the new incident to the beginning of the list

    incidents.unshift(incident);

    // Save and display the information

    const saved = saveIncidents();

    renderDashboard();
    displayAnalysis(incident);

    // Reset the form

    form.reset();

    if (!saved) {

    formStatus.textContent =
        "Incident analyzed, but browser storage is unavailable.";

} else if (incident.analysisMode === "frontend-rules") {

    formStatus.textContent =
        "Backend unavailable. Local demonstration saved.";

} else if (incident.analysisMode === "backend-rules") {

    formStatus.textContent =
        "AI unavailable. Backend rule-based analysis saved.";

} else if (incident.aiModel && !incident.analysisWarning) {

    formStatus.textContent =
        "AI analysis completed using " + incident.aiModel;

} else {

    formStatus.textContent =
        "Backend analysis completed and saved.";
}

    document.getElementById("analysis-panel")
        .scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// Display analysis results

function displayAnalysis(incident) {

    const analysis = incident.analysis;

    const modeElement =
        document.getElementById("analysis-mode");

    modeElement.classList.remove(
        "ai-active",
        "ai-fallback"
    );

    if (incident.analysisMode === "openai") {

        modeElement.textContent =
            "AI-generated analysis | OpenAI";

        modeElement.classList.add("ai-active");

    } else if (incident.analysisMode === "backend-rules") {

        modeElement.textContent =
            "Rule-based demonstration — not AI-generated";

        modeElement.classList.add("ai-fallback");

    } else {

        modeElement.textContent =
            "Local demonstration review";
    }

    document.getElementById("empty-analysis").hidden = true;
    document.getElementById("ai-loading").hidden = true;
    document.getElementById("analysis-result").hidden = false;

    document.getElementById("result-summary").textContent =
        analysis.summary;

    document.getElementById("result-reaction").textContent =
        analysis.reaction;

    document.getElementById("result-cause").textContent =
        analysis.cause;

    document.getElementById("result-recommendation").textContent =
        analysis.recommendation;

    document.getElementById("result-prevention").textContent =
        analysis.prevention;

    const actionList =
        document.getElementById("result-action-plan");

    actionList.replaceChildren();

    const actionPlan = Array.isArray(analysis.action_plan)
        ? analysis.action_plan
        : [];

    const steps = actionPlan.length > 0
        ? actionPlan
        : ["No action plan was recorded for this incident."];

    steps.forEach(function (step) {

        const item = document.createElement("li");
        item.textContent = step;
        actionList.appendChild(item);
    });

    document.getElementById("result-model").textContent =
        incident.analysisMode === "openai"
            ? (incident.aiModel || "OpenAI")
            : "Rule-based demonstration";

    document.getElementById("result-processing-time").textContent =
        typeof incident.processingMs === "number"
            ? (incident.processingMs / 1000).toFixed(2) + " seconds"
            : "Not recorded";

    document.getElementById("result-instance").textContent =
        incident.backendInstance || "Not recorded";

    const warningElement =
        document.getElementById("analysis-warning");

    warningElement.hidden = !incident.analysisWarning;
    warningElement.textContent = incident.analysisWarning || "";
}

// Check whether the Flask backend is reachable.

async function checkBackend() {

    const statusElement =
        document.getElementById("backend-status");

    if (!statusElement) {
        return;
    }

    try {

        const response = await fetch(
            API_BASE + "/api/health",
            {
                cache: "no-store",
                signal: AbortSignal.timeout(5000)
            }
        );

        if (!response.ok) {
            throw new Error("Backend unavailable.");
        }

        const health = await response.json();

        statusElement.textContent =
            "Backend online | Version " + health.version;

        statusElement.style.color = "var(--success)";

    } catch (error) {

        statusElement.textContent = "Backend offline";
        statusElement.style.color = "var(--danger)";
    }
}

// Check whether OpenAI analysis is configured.

async function checkAIConfiguration() {

    const statusElement =
        document.getElementById("ai-service-status");

    if (!statusElement) {
        return;
    }

    try {

        const response = await fetch(
            API_BASE + "/api/info",
            {
                cache: "no-store",
                signal: AbortSignal.timeout(5000)
            }
        );

        if (!response.ok) {
            throw new Error("Configuration unavailable.");
        }

        const info = await response.json();

        if (info.ai_enabled) {

            statusElement.textContent =
                "AI configured | " + info.ai_model;

            statusElement.style.color = "var(--success)";

        } else {

            statusElement.textContent =
                "Demonstration mode | AI not enabled";

            statusElement.style.color = "var(--muted)";
        }

        const modeElement =
            document.getElementById("analysis-mode");

        const resultPanel =
            document.getElementById("analysis-result");

        const loadingPanel =
            document.getElementById("ai-loading");

        if (
            modeElement &&
            resultPanel &&
            loadingPanel &&
            resultPanel.hidden &&
            loadingPanel.hidden
        ) {

            modeElement.textContent = info.ai_enabled
                ? "OpenAI analysis configured"
                : "Rule-based demonstration mode";
        }

    } catch (error) {

        statusElement.textContent =
            "AI configuration unavailable";

        statusElement.style.color = "var(--danger)";
    }
}

// Update dashboard statistics

function updateStatistics() {

    document.getElementById("total-incidents").textContent =
        incidents.length;

    document.getElementById("reviewed-incidents").textContent =
        incidents.filter(function (incident) {
            return Boolean(incident.analysis);
        }).length;

    document.getElementById("high-severity").textContent =
        incidents.filter(function (incident) {
            return incident.severity === "High";
        }).length;

    document.getElementById("ai-analyzed-incidents").textContent =
        incidents.filter(function (incident) {
            return incident.analysisMode === "openai";
        }).length;
}

// Create a reusable empty message

function showEmptyMessage(container, message) {

    const paragraph = document.createElement("p");

    paragraph.className = "empty-message";
    paragraph.textContent = message;

    container.appendChild(paragraph);
}

// Display incident history

function renderHistory() {

    incidentList.replaceChildren();

    clearHistory.disabled = incidents.length === 0;

    if (incidents.length === 0) {

        showEmptyMessage(
            incidentList,
            "No incidents recorded yet."
        );

        return;
    }

    incidents.forEach(function (incident) {

        const item = document.createElement("article");
        item.className = "history-item";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = incident.title;

        const information = document.createElement("p");

        const date =
            new Date(incident.createdAt).toLocaleString();

        information.textContent =
            incident.category +
            " | " +
            incident.severity +
            " Severity | " +
            date;

        details.append(title, information);

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.className = "secondary-button";
        viewButton.textContent = "View";

        viewButton.addEventListener("click", function () {

            displayAnalysis(incident);

            document.getElementById("analysis-panel")
                .scrollIntoView({ behavior: "smooth" });
        });

        item.append(details, viewButton);
        incidentList.appendChild(item);
    });
}

// Generate category analytics

function renderAnalytics() {

    categoryChart.replaceChildren();

    if (incidents.length === 0) {

        showEmptyMessage(
            categoryChart,
            "Analytics will appear after you record an incident."
        );

        return;
    }

    categories.forEach(function (category) {

        const count = incidents.filter(function (incident) {
            return incident.category === category;
        }).length;

        const percentage =
            (count / incidents.length) * 100;

        const row = document.createElement("div");
        row.className = "chart-row";

        const label = document.createElement("span");
        label.textContent = category;

        const track = document.createElement("div");
        track.className = "chart-track";

        const fill = document.createElement("div");
        fill.className = "chart-fill";
        fill.style.width = percentage + "%";

        const value = document.createElement("span");
        value.textContent = count;

        track.appendChild(fill);

        row.append(label, track, value);

        categoryChart.appendChild(row);
    });
}

// Update all dashboard components

function renderDashboard() {

    updateStatistics();
    renderHistory();
    renderAnalytics();
}

// Clear all stored incidents

clearHistory.addEventListener("click", function () {

    const confirmed = window.confirm(
        "Delete all incidents from this browser? " +
        "This action cannot be undone."
    );

    if (!confirmed) {
        return;
    }

    try {

        localStorage.removeItem(STORAGE_KEY);
        incidents = [];

        renderDashboard();

        document.getElementById("analysis-result").hidden = true;
        document.getElementById("empty-analysis").hidden = false;

        formStatus.textContent = "Incident history cleared.";

    } catch (error) {

        formStatus.textContent =
            "Unable to clear browser storage.";

        console.error(error);
    }
});

// Light and dark mode

function applyTheme(theme) {

    const darkMode = theme === "dark";

    document.body.classList.toggle("dark-mode", darkMode);

    themeToggle.textContent =
        darkMode ? "Light Mode" : "Dark Mode";

    themeToggle.setAttribute(
        "aria-pressed",
        String(darkMode)
    );
}

themeToggle.addEventListener("click", function () {

    const currentlyDark =
        document.body.classList.contains("dark-mode");

    const nextTheme = currentlyDark ? "light" : "dark";

    applyTheme(nextTheme);

    try {
        localStorage.setItem(THEME_KEY, nextTheme);
    } catch (error) {
        console.error("Unable to save theme:", error);
    }
});

// Load the previous theme

try {
    applyTheme(
        localStorage.getItem(THEME_KEY) || "light"
    );
} catch (error) {
    applyTheme("light");
}

// Initialize the application

renderDashboard();

checkBackend();
checkAIConfiguration();

if (incidents.length > 0) {
    displayAnalysis(incidents[0]);
}

console.log("ResolveAI frontend initialized successfully.");
