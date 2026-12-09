// Purpose: Handle communication between frontend and backend
// rRecieved from Chatgpt

import {Question} from "../models/Question";
import {Test} from "../models/Test"
import {TestRun} from "../models/TestRun"

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

function getAuthHeaders(token, includeContentType = false) {
    if (!token) {
        throw new Error("Authentication token is required.");
    }

    const headers = {
        Authorization: `Bearer ${token}`
    };

    if (includeContentType) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
}

export async function getMessages(token) {
    const response = await fetch(
        `${API_URL}/api/messages/`,
        {
            headers: getAuthHeaders(token)
        }
    );

    if (!response.ok) {
        throw new Error("Failed to retrieve messages");
    }

    return await response.json();
}

export async function createMessage(content, token) {
    const response = await fetch(
        `${API_URL}/api/messages/`,
        {
            method: "POST",
            headers: getAuthHeaders(token, true),
            body: JSON.stringify({ content })
        }
    );

    if (!response.ok) {
        throw new Error("Failed to create message");
    }

    return await response.json();
}

export async function updateMessage(id, content, token) {
    const response = await fetch(
        `${API_URL}/api/messages/${id}`,
        {
            method: "PUT",
            headers: getAuthHeaders(token, true),
            body: JSON.stringify({ content })
        }
    );

    if (!response.ok) {
        throw new Error("Failed to update message");
    }

    return await response.json();
}

export async function getCurrentProfile(token) {
    const response = await fetch(
        `${API_URL}/api/auth/me`,
        {
            method: "GET",
            headers: getAuthHeaders(token)
        }
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        throw new Error(
            errorData.detail || "Failed to retrieve user profile"
        );
    }

    return await response.json();
}

// new stuff
// helper func to handle sending http requests (so we don't have to rewrite it every time)
async function request(path, token, { method = "GET", body, fallback } = {}) {
    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: getAuthHeaders(token, body !== undefined),
        ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const detail = typeof errorData.detail === "string" ? errorData.detail : "";
        throw new Error(detail || fallback || `Request failed (${response.status})`);
    }
    return await response.json();
}

export async function getQuestions(token) {
    const rows = await request("/api/questions/", token, { fallback: "Failed to retrieve questions" });
    return rows.map(Question.fromApi);
}

export async function getTests(token) {
    const rows = await request("/api/assessments/", token, { fallback: "Failed to retrieve assessments" });
    return rows.map(Test.fromApi);
}

export async function getTest(testId, token) {
    const row = await request(`/api/assessments/${encodeURIComponent(testId)}`, token, {
        fallback: "Failed to retrieve assessment"
    });
    return Test.fromApi(row);
}

export async function createTest(test, token) {
    const body = typeof test.toPayload === "function" ? test.toPayload() : test;
    const row = await request("/api/assessments/", token, {
        method: "POST",
        body,
        fallback: "Failed to create assessment"
    });
    return Test.fromApi(row);
}

export async function getTestRuns(testId, token) {
    const rows = await request(`/api/assessments/${encodeURIComponent(testId)}/runs`, token, {
        fallback: "Failed to retrieve runs"
    });
    return rows.map(TestRun.fromSummary);
}

export async function createTestRun(testId, payload, token) {
    const row = await request(`/api/assessments/${encodeURIComponent(testId)}/runs`, token, {
        method: "POST",
        body: payload,
        fallback: "Failed to submit run"
    });
    return TestRun.fromReport(row);
}

export async function getTestRun(runId, token) {
    const row = await request(`/api/runs/${encodeURIComponent(runId)}`, token, {
        fallback: "Failed to retrieve score report"
    });
    return TestRun.fromReport(row);
}
