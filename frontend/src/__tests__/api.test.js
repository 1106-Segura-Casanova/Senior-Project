// Purpose: unit test to check that the frontend can communicate w/ the backend properly

import {
    describe,
    it,
    expect,
    vi,
    afterEach
} from "vitest";

import {
    getMessages,
    createMessage,
    updateMessage,
    getCurrentProfile,
    getQuestions,
    getTests,
    createTest,
    getTestRuns,
    createTestRun,
    getTestRun
} from "../services/api";
import {Question} from "../models/Question";
import {Test} from "../models/Test"
import {TestRun} from "../models/TestRun"

describe("API Service", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("retrieves messages using the authentication token", async () => {
        const mockMessages = [
            { id: 1, content: "Test message" }
        ];

        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(mockMessages)
        }));

        const result = await getMessages("test-token");

        expect(fetch).toHaveBeenCalledWith(
            "http://localhost:8000/api/messages/",
            {
                headers: {
                    Authorization: "Bearer test-token"
                }
            }
        );

        expect(result).toEqual(mockMessages);
    });

    it("creates a message with authentication", async () => {
        const mockMessage = {
            id: 1,
            content: "New message"
        };

        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(mockMessage)
        }));

        const result = await createMessage(
            "New message",
            "test-token"
        );

        expect(fetch).toHaveBeenCalledWith(
            "http://localhost:8000/api/messages/",
            {
                method: "POST",
                headers: {
                    Authorization: "Bearer test-token",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    content: "New message"
                })
            }
        );

        expect(result).toEqual(mockMessage);
    });

    it("updates a message using its ID and authentication token", async () => {
        const mockMessage = {
            id: 5,
            content: "Updated message"
        };

        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(mockMessage)
        }));

        const result = await updateMessage(
            5,
            "Updated message",
            "test-token"
        );

        expect(fetch).toHaveBeenCalledWith(
            "http://localhost:8000/api/messages/5",
            {
                method: "PUT",
                headers: {
                    Authorization: "Bearer test-token",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    content: "Updated message"
                })
            }
        );

        expect(result).toEqual(mockMessage);
    });

    it("retrieves the current user's profile", async () => {
        const mockProfile = {
            id: 1,
            email: "test@example.com"
        };

        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(mockProfile)
        }));

        const result = await getCurrentProfile("test-token");

        expect(fetch).toHaveBeenCalledWith(
            "http://localhost:8000/api/auth/me",
            {
                method: "GET",
                headers: {
                    Authorization: "Bearer test-token"
                }
            }
        );

        expect(result).toEqual(mockProfile);
    });

    it("rejects requests without an authentication token", async () => {
        await expect(getMessages()).rejects.toThrow(
            "Authentication token is required."
        );

        expect(fetch).not.toHaveBeenCalled();
    });

    it("handles failed message retrieval", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: false
        }));

        await expect(
            getMessages("test-token")
        ).rejects.toThrow("Failed to retrieve messages");
    });

    it("retrieves the question bank and test as model instances", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue([])
        });
        vi.stubGlobal("fetch", fetchMock);
        expect(await getQuestions("test-token")).toEqual([]);
        expect(await getTests("test-token")).toEqual([]);
        expect(fetchMock).toHaveBeenNthCalledWith(1, "http://localhost:8000/api/questions/", {
            method: "GET",
            headers: {Authorization: "Bearer test-token"}
        });
        expect(fetchMock).toHaveBeenNthCalledWith(2, "http://localhost:8000/api/assessments/", {
            method: "GET",
            headers: {Authorization: "Bearer test-token"}
        });
    });

    it("creates a test from a Test draft and returns a Test", async () => {
        const created = {testId: "supply-planner", title: "Supply Planner", description: "", author: "Me", questionIds: [2, 3]};
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(created)
        }));
        const draft = new Test({title: "Supply Planner "}).addQuestion(2).addQuestion(3);
        const result = await createTest(draft, "test-token");
        expect(fetch).toHaveBeenCalledWith("http://localhost:8000/api/assessments/", {
            method: "POST",
            headers: {
                Authorization: "Bearer test-token",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ title: "Supply Planner", description: "", questionIds: [2, 3] })
        });
        expect(result).toBeInstanceOf(Test);
        expect(result.testId).toBe("supply-planner");
    });

    it("maps questions to the Question model with strategies and artifacts", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue([
                {
                    questionId: 1,
                    prompt: "Safety Stock Levels",
                    context: {category: "inventory", topic: "Inventory", difficulty: "Easy"},
                    questionTypeId: 1,
                    scoringCriteria: {optimal_strategy: "C"},
                    questionType: {questionTypeId: 1, typeName: "case-stuby"},
                    strategies: [{strategyId: 5, questionId: 1, optionKey: "C", name: "Combine"}],
                    artifacts: [{artifactId: 7, questionId: 1, type: "snapshot", metadata: {name: "Reno DC"}}]
                }
            ])
        }));
        const [question] = await getQuestions("test-token");
        expect(question).toBeInstanceOf(Question);
        expect(question.getPrompt()).toBe("Safety Stock Levels");
        expect(question.category).toBe("inventory");
        expect(question.questionType.getTypeName()).toBe("case-stuby");
        expect(question.getStrategies()[0].label).toBe("C. Combine");
        expect(question.getArtifacts("snapshot")[0].getContent()).toEqual({name: "Reno DC"});
    });

    it("lists, submits, and read runs", async () => {
        const row = {runId: 3, testId: "warehouse-supervisor"};
        const fetchMock = vi.fn().mockResolvedValueOnce({ok:true, json: vi.fn().mockResolvedValue([row])}).mockResolvedValue({ok: true, json: vi.fn().mockResolvedValue(row)});
        vi.stubGlobal("fetch", fetchMock);
        await getTestRuns("warehouse-supervisor", "test-token");
        const submitted = await createTestRun("warehouse-supervisor", { choices: [] }, "test-token");
        const report = await getTestRun(3, "test-token");
        expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/assessments/warehouse-supervisor/runs");
        expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/assessments/warehouse-supervisor/runs");
        expect(fetchMock.mock.calls[1][1].method).toBe("POST");
        expect(fetchMock.mock.calls[1][1].body).toBe(JSON.stringify({ choices: [] }));
        expect(fetchMock.mock.calls[2][0]).toBe("http://localhost:8000/api/runs/3");
        expect(submitted).toBeInstanceOf(TestRun);
        expect(report).toBeInstanceOf(TestRun);
    });

    it("surfaces the API's error detail for library requests", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: false,
            status: 404,
            json: vi.fn().mockResolvedValue({detail: "Assessment not found"})
        }));
        await expect(getTestRuns("missing", "test-token")).rejects.toThrow("Assessment not found");
    });

    it("handles API errors when retrieving the user profile", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: false,
            json: vi.fn().mockResolvedValue({
                detail: "Invalid or expired authentication token"
            })
        }));

        await expect(
            getCurrentProfile("test-token")
        ).rejects.toThrow(
            "Invalid or expired authentication token"
        );
    });

});
