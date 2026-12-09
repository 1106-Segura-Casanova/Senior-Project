// Purpose: unit tests that check that things get rendered properly 
import {
    render,
    screen,
    fireEvent,
    waitFor
} from "@testing-library/react";
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";
import {
    MemoryRouter
} from "react-router-dom";
import App from "../App";
import {AuthProvider} from "../context/AuthContext";
import {LibraryProvider} from "../context/LibraryContext";
import {
    subscribeToAuthChanges,
    getUserToken,
    loginUser,
    registerUser,
    updateDisplayName,
    friendlyAuthError,
} from "../services/auth";
import {
    getCurrentProfile,
    getQuestions,
    getTests,
    createTest,
    getTestRuns,
    createTestRun,
    getTestRun
} from "../services/api";
import {
    Test
} from "../models/Test";
import {
    QUESTIONS,
    TESTS,
    RUNS,
    REPORT_9
} from "../test/fixtures";


// Mock firebase auth
vi.mock("../services/auth", () => ({
    subscribeToAuthChanges: vi.fn(),
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
    getUserToken: vi.fn(),
    updateDisplayName: vi.fn(),
    friendlyAuthError: (err) => err?.message ?? "error"
}));

// Mock API funcs
vi.mock("../services/api", () => ({
    getCurrentProfile: vi.fn(),
    getQuestions: vi.fn(),
    getTests: vi.fn(),
    getTest: vi.fn(),
    createTest: vi.fn(),
    getTestRuns: vi.fn(),
    createTestRun: vi.fn(),
    getTestRun: vi.fn()
}));

const FAKE_USER = {
    uid: "firebase-uid-123",
    email: "test@example.com",
    displayName: "Test User",
    getIdToken: vi.fn().mockResolvedValue("test-firebase-token")
};

function renderAt(path, {user = null} = {}){
    subscribeToAuthChanges.mockImplementation((callback) => {
        callback(user);
        return vi.fn();
    });
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <LibraryProvider>
                    <App/>
                </LibraryProvider>
            </AuthProvider>
        </MemoryRouter>
    );
}

describe("Jomini Library App", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        window.localStorage.clear();
        getUserToken.mockResolvedValue("test-firebase-token");
        getCurrentProfile.mockResolvedValue({
            id: 1,
            email: "test@example.com",
            display_name: "Test User",
            firebase_uid: "test-firebase-uid",
            created_at: new Date().toISOString()
        });
        getQuestions.mockResolvedValue(QUESTIONS);
        getTests.mockResolvedValue(TESTS);
        getTestRuns.mockImplementation(async (testId) => RUNS[testId] ?? []);
        getTestRun.mockImplementation(async (runId) => {
            if(String(runId) === "9") return REPORT_9;
            if(String(runId) === "10") return REPORT_9.clone({runId: 10});
            throw new Error("Run not found");
        });
        createTestRun.mockResolvedValue(REPORT_9.clone({runId: 10}));
        createTest.mockImplementation(
            async (draft) =>
                new Test({
                    testId: "night-shift-lead",
                    title: draft.title,
                    description: draft.description,
                    createdBy: 1,
                    author: "Test User",
                    questionIds: draft.questionIds
                })
        );
    });

    it("renders the landing page with sign up and log in actions", async () => {
        renderAt("/");
        expect(screen.getByText("The Jomini Library")).toBeInTheDocument();
        expect(screen.getByText(/Trusted by these companies/i)).toBeInTheDocument();
        expect(screen.getByRole("link", {name: "Sign up"})).toHaveAttribute("href", "/signup");
        expect(screen.getByRole("link", {name: "Log in"})).toHaveAttribute("href", "/login");
    });
    it("redirects signed-out visitors from the library to the login page", async () => {
        renderAt("/library");
        expect(await screen.findByText("Welcome back")).toBeInTheDocument();
    });

    it("logs in with email and password", async () => {
        loginUser.mockResolvedValue(FAKE_USER);
        renderAt("/login");
        fireEvent.change(screen.getByLabelText("Email"), {target: {value: "test@example.com"}});
        fireEvent.change(screen.getByLabelText("Password"), {target: {value: "password123"}});
        fireEvent.click(screen.getByRole("button", {name: "Log in"}));
        await waitFor(() => {
            expect(loginUser).toHaveBeenCalledWith("test@example.com", "password123");
        });
    });
    it("shows an error when login fails", async () => {
        loginUser.mockRejectedValue(new Error("Email or password is incorrect."));
        renderAt("/login");
        fireEvent.change(screen.getByLabelText("Email"), {target:{value: "test@example.com"}});
        fireEvent.change(screen.getByLabelText("Password"), {target: {value: "wrong"}});
        fireEvent.click(screen.getByRole("button", {name: "Log in"}));
        expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    });
    it("creates an account and stores the display name", async () => {
        registerUser.mockResolvedValue(FAKE_USER);
        updateDisplayName.mockResolvedValue(FAKE_USER);
        renderAt("/signup");
        fireEvent.change(screen.getByLabelText("Full name"), { target: {value: "Kevin Tran"}});
        fireEvent.change(screen.getByLabelText("Email"), {target: {value: "name@example.com"}});
        fireEvent.change(screen.getByLabelText("Password"), {target: {value: "longpassword"}});
        fireEvent.click(screen.getByRole("button", { name: "Create account" }));
        await waitFor(() => {
            expect(registerUser).toHaveBeenCalledWith("name@example.com", "longpassword");
            expect(updateDisplayName).toHaveBeenCalledWith(FAKE_USER, "Kevin Tran");
        });
    });

    it("shows the library with the user's profile name when signed in", async () => {
        renderAt("/library", {user: FAKE_USER});
        expect(await screen.findByRole("heading", {name: "Jomini Library"})).toBeInTheDocument();
        expect(await screen.findByText("Safety Stock Levels")).toBeInTheDocument();
        expect(screen.getByText("Inventory & Supply Chain")).toBeInTheDocument();
        expect(getQuestions).toHaveBeenCalledWith("test-firebase-token");
        expect(getTests).toHaveBeenCalledWith("test-firebase-token");
        await waitFor(() => {
            expect(getCurrentProfile).toHaveBeenCalledWith("test-firebase-token");
        });
        expect(await screen.findByText("Test User")).toBeInTheDocument();
    });
    it("shows a selected assessment with its runs", async () => {
        renderAt("/assessments/warehouse-supervisor", {user: FAKE_USER});
        expect(await screen.findByRole("heading", {name: "Warehouse Supervisor"})).toBeInTheDocument();
        expect(await screen.findByText("Kevin Tran")).toBeInTheDocument();
        expect(screen.getByText("Oct 27, 2026")).toBeInTheDocument();
        expect(screen.getByText("48:12")).toBeInTheDocument();
        expect(screen.getByText("9 questions, est. 0 hr 54 min")).toBeInTheDocument();
        expect(getTestRuns).toHaveBeenCalledWith("warehouse-supervisor", "test-firebase-token");
       expect(screen.getByRole("link", {name: "Jomini Library"})).toHaveAttribute("href", "/library");
    });
    it("creates an assessment through the API and opens it", async () => {
        renderAt("/library/create", {user: FAKE_USER});
        fireEvent.click(await screen.findByRole("button", {name: /Safety Stock Levels/}));
        fireEvent.click(screen.getByRole("button", {name: /EOQ Calculation/}));
        fireEvent.change(screen.getByLabelText("Assessment name"), {target: { value: "Night Shift Lead"}});
        fireEvent.click(screen.getByRole("button", {name: "Done"}));
        await waitFor(() => {
            expect(createTest).toHaveBeenCalledTimes(1);
        });
        const [draft, token] = createTest.mock.calls[0];
        expect(draft).toBeInstanceOf(Test);
        expect(draft.toPayload()).toEqual({ title: "Night Shift Lead", description: "", questionIds: [1, 2] });
        expect(token).toBe("test-firebase-token");
        expect(await screen.findByRole("heading", {name:"Night Shift Lead"})).toBeInTheDocument();
    });
    it("opens the details modal from a question's Submit button", async () => {
        renderAt("/assessments/warehouse-supervisor/run/1", {user: FAKE_USER});
        expect(await screen.findByText("The Reno–Sacramento Stockout")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: "Submit"}));
        expect(await screen.findByRole("dialog")).toBeInTheDocument();
        expect(screen.getByText("Before you submit")).toBeInTheDocument();
    });
    it("submits a run with the candidate's answers and opens its score report", async () => {
        window.sessionStorage.clear();
        renderAt("/assessments/warehouse-supervisor/run/1", {user: FAKE_USER});
        await screen.findByText("The Reno–Sacramento Stockout");
        fireEvent.change(screen.getByPlaceholderText(/Note key numbers/), {target: {value: "Reno is short."}});
        fireEvent.click(screen.getByRole("button", {name: /Choose a Strategy/}));
        fireEvent.click(screen.getByRole("button", {name: /C\. Combine/}));
        fireEvent.click(screen.getByRole("button", {name: "Submit"}));
        const dialog = await screen.findByRole("dialog");
        fireEvent.change(screen.getByLabelText("Phone number"), {target: {value: "(123) 123-4567"}});
        fireEvent.submit(dialog);
        await waitFor(() => {
            expect(createTestRun).toHaveBeenCalledTimes(1);
        });
        const [testId, payload, token] = createTestRun.mock.calls[0];
        expect(testId).toBe("warehouse-supervisor");
        expect(token).toBe("test-firebase-token");
        expect(payload.candidateName).toBe("Test User");
        expect(payload.candidateEmail).toBe("test@example.com");
        expect(payload.candidatePhone).toBe("(123) 123-4567");
        expect(payload.startTime).toBeTruthy();
        expect(payload.choices).toEqual([
            {
                questionId: 10,
                selectedOption: "C",
                path: [],
                observationsText: "Reno is short.",
                justificationText: "",
                implementationText: "",
                answerText: "",
                decisions: []
            }
        ]);
        expect(await screen.findByText("67 / 90")).toBeInTheDocument();
        expect(getTestRun).toHaveBeenCalledWith("10", "test-firebase-token");
    });
    it("branches through Stage 3 sub-strategies to the Stage 4 steps of the leaf", async () => {
        window.sessionStorage.clear();
        renderAt("/assessments/warehouse-supervisor/run/1", { user: FAKE_USER });
        await screen.findByText("The Reno–Sacramento Stockout");
        fireEvent.click(screen.getByRole("button", {name: /Strategy Implementations/}));
        fireEvent.click(screen.getByRole("button", {name: /Execute the Strategy/}));
        expect(screen.getByText("Pick a strategy in Stage 2 to see how you would carry it out.")).toBeInTheDocument();
        expect(screen.getByText("Reach the last step in Stage 3 to see the decisions.")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: /Choose a Strategy/}));
        fireEvent.click(screen.getByRole("button", {name: /A\. Transfer/}));
        fireEvent.change(screen.getByLabelText("How much to transfer?"), {target: { value: "10011"}});

        expect(screen.getByLabelText("How much to transfer?")).toHaveValue("10011");
        fireEvent.click(screen.getByRole("button", {name: /C\. Combine/}));
        expect(screen.queryByText("How much to transfer?")).not.toBeInTheDocument();
        expect(screen.getByText("Sub-strategies of C")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: /^C2/}));
        expect(screen.getByText("Sub-strategies of C2")).toBeInTheDocument();
        expect(screen.getByText("Pick a sub-strategy of C2 to continue.")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: /^C2\.1/}));
        expect(screen.getByText("Which supplier ships first?")).toBeInTheDocument();
        expect(screen.getByText(/Your path: C\s+→\s+C2\s+→\s+C2\.1/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: /^C1/}));
        expect(screen.queryByText("Sub-strategies of C2")).not.toBeInTheDocument();
        expect(screen.getByText("How much to transfer now?")).toBeInTheDocument();
        expect(screen.getByRole("button", {name: /Execute the Strategy – C1\. Transfer first/})).toBeInTheDocument();
    });

    it("renders the score report", async () => {
        renderAt("/assessments/warehouse-supervisor/results/9", { user: FAKE_USER });
        expect(await screen.findByText("67 / 90")).toBeInTheDocument();
        expect(screen.getByText(/74%\s*·\s*Proficient/)).toBeInTheDocument();
        expect(screen.getByText(/^Question scores/)).toBeInTheDocument();
        expect(screen.getByText("Cross-Docking Basics")).toBeInTheDocument();
        expect(screen.getByText(/Completed Oct 27, 2026/)).toBeInTheDocument();
        expect(getTestRun).toHaveBeenCalledWith("9", "test-firebase-token");
    });
    it("shows the candidate's answers on the review page", async () => {
        renderAt("/assessments/warehouse-supervisor/results/9/review/1", { user: FAKE_USER });
        expect(await screen.findByText("Score: 6 / 10")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Chose Transfer.")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /A\. Transfer · Their pick/ })).toBeInTheDocument();
        expect(screen.getByText("Chose: 48 pallets (2 trucks)")).toBeInTheDocument();
    });
});
