// Purpose: unit test to check that the models we made for the frontend behave properly

import { describe, it, expect } from "vitest";
import { Test } from "../models/Test";
import { Choice } from "../models/Choice";
import { TestRun } from "../models/TestRun";
import { Page } from "../models/Page";
import { Resource, authSession, sessionStore } from "../models/Resource";
import { QUESTIONS, REPORT_9 } from "../test/fixtures";

describe("Test", () => {
    it("adds, removes and reorders questions without duplicates", () => {
        let test = new Test({ title: "Night Shift" });
        test = test.addQuestion(QUESTIONS[0]).addQuestion(2).addQuestion(2).addQuestion(4, 0);
        expect(test.questionIds).toEqual([4, 1, 2]);
        expect(test.removeQuestion(1).questionIds).toEqual([4, 2]);
        expect(test.reorderQuestions([2, 99]).questionIds).toEqual([2, 4, 1]);
        expect(test.getQuestions(QUESTIONS).map((q) => q.getPrompt())).toEqual([
            "The Bullwhip Effect",
            "Safety Stock Levels",
            "EOQ Calculation"
        ]);
        expect(test.toPayload()).toEqual({ title: "Night Shift", description: "", questionIds: [4, 1, 2] });
    });
});

describe("Question, Strategy, Artifact, QuestionType", () => {
    const question = QUESTIONS.find((q) => q.questionId === 10);
    it("exposes prompt, strategies, artifacts and validation", () => {
        expect(question.getPrompt()).toBe("Cross-Docking Basics");
        expect(question.getStrategies().map((s) => s.optionKey)).toEqual(["A", "B", "C"]);
        expect(question.optimalStrategy.name).toBe("Combine");
        expect(question.getArtifacts("snapshot")[0].validateFormat()).toBe(true);
        expect(question.getArtifacts("document")).toEqual([]);
        expect(question.questionType.renderInput()).toHaveLength(4);
        expect(question.maxPoints).toBe(15);
        const bad = new Choice({ questionId: 10 }).selectOption("Z").setDecision(1001, 10010);
        const errors = ["Unknown strategy 'Z'.", "Step 1001 does not belong to the selected strategy."];
        expect(question.validateAnswer(bad)).toEqual(errors);
        expect(bad.validate(question)).toEqual(errors);
    });
    it("scores Stages 2–4 like the backend", () => {
        const choice = new Choice({ questionId: 10 })
            .selectOption("C", question.findStrategy("C"))
            .selectSubStrategy(0, "c1")
            .setDecision(1021, 10210)
            .setDecision(1022, 10220)
            .setObservations("seen");
        expect(question.scoreStages(choice).map((s) => [s.stage, s.grade, s.points])).toEqual([
            [2, "A", 5],
            [3, "A", 5],
            [4, "D", 2]
        ]);
        expect(question.scoreChoice(choice)).toBe(12);
        expect(question.scoreChoice(new Choice({questionId: 10}))).toBe(0);
        expect(choice.isEmpty()).toBe(false);
        expect(choice.strategyId).toBe(question.findStrategy("C").strategyId);
        const a = new Choice({ questionId: 10 }).selectOption("A").setDecision(1001, 10010);
        expect(question.scoreStages(a).map((s) => s.points)).toEqual([1, 5, 1]);
    });
    it("follows sub-strategies to the leaf whose steps make up Stage 4", () => {
        const { nodes, errors } = question.resolvePath("C", ["C2", "C2.1"]);
        expect(nodes.map((n) => n.optionKey)).toEqual(["C2", "C2.1"]);
        expect(errors).toEqual([]);
        expect(question.resolvePath("C", ["C2", "C1"]).errors).toEqual(["'C1' is not a sub-strategy of 'C2'."]);
        expect(question.decisionOwner("C", ["C2", "C2.1"]).getSteps()[0].question).toBe("Which supplier ships first?");
        expect(question.decisionOwner("A", []).optionKey).toBe("A");
        let choice = new Choice({ questionId: 10 }).selectOption("C").selectSubStrategy(0, "C2").selectSubStrategy(1, "C2.1");
        expect(choice.path).toEqual(["C2", "C2.1"]);
        choice = choice.setDecision(10031, 100310);
        choice = choice.selectSubStrategy(0, "C1");
        expect(choice.path).toEqual(["C1"]);
        expect(choice.decisions).toEqual([]);
        expect(choice.selectOption("A").path).toEqual([]);
        expect(choice.toPayload().path).toEqual(["C1"]);
    });
    it("clears Stage 3 picks when the strategy changes", () => {
        let choice = new Choice({ questionId: 10 }).selectOption("A").setDecision(1001, 10010);
        expect(choice.getDecision(1001)).toBe(10010);
        expect(choice.selectOption("A").decisions).toHaveLength(1);
        choice = choice.selectOption("B");
        expect(choice.decisions).toEqual([]);
        expect(choice.getDecision(1001)).toBeNull();
        expect(choice.setDecision(1011, 10110).setDecision(1011, "").decisions).toEqual([]);
    });
    it("drops old string decisions from saved drafts", () => {
        expect(new Choice({ questionId: 10, decisions: ["48 pallets (2 trucks)", "", ""] }).decisions).toEqual([]);
    });
});

describe("TestRun", () => {
    it("starts, collects answers, completes and scores locally", () => {
        const questions = [10, 11].map((id) => QUESTIONS.find((q) => q.questionId === id));
        let run = TestRun.startRun("warehouse-supervisor");
        expect(run.status).toBe("in_progress");
        expect(run.startTime).toBeTruthy();
        run = run.submitAnswer(new Choice({ questionId: 10 }).selectOption("A"));
        run = run.submitAnswer(new Choice({ questionId: 10 }).selectOption("C").setDecision(1021, 10210));
        run = run.submitAnswer(new Choice({ questionId: 11 }));
        expect(run.choices).toHaveLength(2);
        expect(run.getChoice(10).selectedOption).toBe("C");
        expect(run.calculateScore(questions)).toBe(5);
        const payload = run.toPayload({ fullName: "Kevin", email: "name@email.com", phone: "" });
        expect(payload.candidateName).toBe("Kevin");
        expect(payload.candidatePhone).toBeNull();
        expect(payload.choices).toHaveLength(1); // the empty answer to question 11 is not sent
        const completed = run.completeRun(questions);
        expect(completed.isCompleted).toBe(true);
        expect(completed.score).toBe(5);
        expect(completed.maxScore).toBe(30);
        const restored = TestRun.fromJSON(JSON.parse(JSON.stringify(run)));
        expect(restored.getChoice(10)).toBeInstanceOf(Choice);
    });
    it("maps a score report", () => {
        expect(REPORT_9.candidateName).toBe("Kevin Tran");
        expect(REPORT_9.questionScores[0].question.getPrompt()).toBe("Cross-Docking Basics");
        expect(REPORT_9.getChoice(10).decisions[0]).toEqual({ stepId: 1001, optionId: 10011 });
    });
});

describe("Page and Resource", () => {
    it("builds paths, validates params and knows which pages need auth", () => {
        const page = new Page({
            pageId: "p",
            title: "P",
            route: "/assessments/:assessmentId/results/:runId",
            components: [],
            resources: [authSession]
        });
        expect(page.params).toEqual(["assessmentId", "runId"]);
        expect(page.requiresAuth()).toBe(true);
        expect(page.buildPath({ assessmentId: "a b", runId: 3 })).toBe("/assessments/a%20b/results/3");
        expect(page.validateInput({ assessmentId: "x" })).toEqual(["runId"]);
        const calls = [];
        page.navigateTo((path) => calls.push(path), { assessmentId: "x", runId: 1 });
        expect(calls).toEqual(["/assessments/x/results/1"]);
        expect(() => page.navigateTo(() => {}, {})).toThrow(/needs assessmentId, runId/);
        expect(page.render()).toBeNull();
    });
    it("storage resources fail soft and can be closed", () => {
        expect(sessionStore.execute("set", "k", { a: 1 })).toBe(true);
        expect(sessionStore.execute("get", "k")).toEqual({ a: 1 });
        expect(sessionStore.execute("remove", "k")).toBe(true);
        expect(sessionStore.execute("get", "k")).toBeNull();
        const closed = new Resource({ resourceId: "x", resourceType: "test", handlers: { ping: () => "pong" } });
        expect(closed.execute("ping")).toBe("pong");
        closed.close();
        expect(() => closed.execute("ping")).toThrow(/closed/);
        expect(closed.open().isEnabled).toBe(true);
    });
});