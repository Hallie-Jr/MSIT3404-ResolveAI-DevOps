/* ==========================================
   RESOLVEAI - FRONTEND APPLICATION LOGIC
   Version 1.0 - Local Demonstration
   ========================================== */

// Storage keys

const STORAGE_KEY = "resolveai_incidents_v1";
const THEME_KEY = "resolveai_theme";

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

form.addEventListener("submit", function (event) {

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

    incident.analysis = generateAnalysis(incident);

    // Add the new incident to the beginning of the list

    incidents.unshift(incident);

    // Save and display the information

    const saved = saveIncidents();

    renderDashboard();
    displayAnalysis(incident);

    // Reset the form

    form.reset();

    formStatus.textContent = saved
        ? "Incident saved successfully in this browser."
        : "Incident added for this session only. Browser storage is unavailable.";

    document.getElementById("analysis-panel")
        .scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// Display analysis results

function displayAnalysis(incident) {

    document.getElementById("empty-analysis").hidden = true;
    document.getElementById("analysis-result").hidden = false;

    document.getElementById("result-summary").textContent =
        incident.analysis.summary;

    document.getElementById("result-reaction").textContent =
        incident.analysis.reaction;

    document.getElementById("result-cause").textContent =
        incident.analysis.cause;

    document.getElementById("result-recommendation").textContent =
        incident.analysis.recommendation;

    document.getElementById("result-prevention").textContent =
        incident.analysis.prevention;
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

if (incidents.length > 0) {
    displayAnalysis(incidents[0]);
}

console.log("ResolveAI frontend initialized successfully.");
