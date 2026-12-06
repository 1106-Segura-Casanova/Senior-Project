// Purpose: test class is responsible for the individual test attempt and its results. It can start a run, submit answers, complete the run, and calculate the score. 

import { Choice } from "./Choice";
import { Question } from "./Question";

export class TestRun {
    constructor({
        runId = null,
        testId,
        testTitle = "",
        candidateName = null,
        candidateEmail = null,
        candidatePhone = null,
        startTime = null,
        endTime = null,
        durationSeconds = null,
        score = 0,
        maxScore = 0,
        status = "in_progress",
        choices = [],


        // score-report after submitting 
        pct = 0,
        level = "",
        grade = "", 
        grader = "",
        categories = [],
        questionScores = []
    }) {
        this.runId = runId;
        this.testId = testId;
        this.testTitle = testTitle;
        this.candidateName = candidateName;
        this.candidateEmail = candidateEmail;
        this.candidatePhone = candidatePhone;
        this.startTime = startTime;
        this.endTime = endTime;
        this.durationSeconds = durationSeconds;
        this.score = score;
        this.maxScore = maxScore;
        this.status = status;
        this.choices = choices.map((c) => (c instanceof Choice ? c : Choice.fromJSON(c)));
        this.pct = pct;
        this.level = level;
        this.grade = grade;
        this.grader = grader;
        this.categories = categories;
        this.questionScores = questionScores.map((entry) => ({
            ...entry,
            question: entry.question instanceof Question ? entry.question : Question.fromApi(entry.question)
        }));
    }

    static fromSummary(json) {
        return new TestRun(json);
    }

    static fromReport(json) {
        return new TestRun({
            ...json,
            candidateName: json.candidate?.name ?? null,
            candidateEmail: json.candidate?.email ?? null,
            candidatePhone: json.candidate?.phone ?? null
        });
    }

    static fromJSON(json) {
        return new TestRun(json);
    }

    // new attempt stores when a test is started 
    static startRun(testId) {
        return new TestRun({ testId, startTime: new Date().toISOString(), status: "in_progress" });
    }

    clone(changes = {}) {
        return new TestRun({ ...this, ...changes });
    }

    getChoice(questionId) {
        return this.choices.find((c) => c.questionId === Number(questionId)) ?? null;
    }

    submitAnswer(choice) {
        const others = this.choices.filter((c) => c.questionId !== choice.questionId);
        return this.clone({ choices: [...others, choice] });
    }

    calculateScore(questions = []) {
        return questions.reduce((sum, question) => sum + question.scoreChoice(this.getChoice(question.questionId)), 0);
    }

    completeRun(questions = []) {
        return this.clone({
            endTime: new Date().toISOString(),
            status: "completed",
            score: this.calculateScore(questions),
            maxScore: questions.reduce((sum, q) => sum + q.maxPoints, 0)
        });
    }

    get isCompleted() {
        return this.status === "completed";
    }

    // API Post for submitting 
    toPayload(candidate = {}) {
        return {
            candidateName: candidate.fullName || candidate.candidateName || null,
            candidateEmail: candidate.email || candidate.candidateEmail || null,
            candidatePhone: candidate.phone || candidate.candidatePhone || null,
            startTime: this.startTime,
            choices: this.choices.filter((c) => !c.isEmpty()).map((c) => c.toPayload())
        };
    }

    toJSON() {
        return { ...this, choices: this.choices.map((c) => c.toJSON()) };
    }
}
