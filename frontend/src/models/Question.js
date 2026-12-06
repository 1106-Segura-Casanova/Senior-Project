// Purpose: Question class diagram, used in stages 1-4, but primarily in stages 2-4. A Question has a prompt, context, category, topic, difficulty, title, kind, brief, instructions, artifact notes, question type, scoring criteria, strategies (Stage 2), and artifacts (Stage 1). It can validate a Choice and score it.
import { QuestionType } from "./QuestionType";
import { Strategy } from "./Strategy";
import { Artifact } from "./Artifact";

// A-F grading scale for evaluation.
export const GRADE_SCALE = [
    [0.9, "A", 5],
    [0.8, "B", 4],
    [0.7, "C", 3],
    [0.6, "D", 2],
    [0, "F", 1]
];
export const STAGE_POINTS = 5;

export function gradeFor(score) {
    const [, letter, points] = GRADE_SCALE.find(([floor]) => score >= floor) ?? GRADE_SCALE[GRADE_SCALE.length - 1];
    return { letter, points };
}

// From the Jomini Library Brainstorming gooodnotes, this is from our math grading rubric. 
function rankRatio(picked, available) {
    const best = Math.max(0, ...available.map((item) => Number(item.points ?? 0)));
    return best <= 0 ? 1 : Math.max(0, Number(picked.points ?? 0)) / best;
}

export class Question {
    constructor({
        questionId,
        prompt,
        context = {},
        category,
        topic,
        difficulty,
        title,
        kind,
        brief,
        instructions,
        artifactNotes,
        questionTypeId = null,
        scoringCriteria = {},
        questionType = null,
        strategies = [],
        artifacts = []
    }) {
        this.questionId = questionId;
        this.prompt = prompt;
        this.category = category ?? context?.category ?? "";
        this.topic = topic ?? context?.topic ?? "";
        this.difficulty = difficulty ?? context?.difficulty ?? "";
        this.title = title ?? context?.title ?? "";
        this.kind = kind ?? context?.kind ?? "";
        this.brief = brief ?? context?.brief ?? "";
        this.instructions = instructions ?? context?.instructions ?? "";
        this.artifactNotes = artifactNotes ?? context?.artifacts_note ?? "";
        this.questionTypeId = questionTypeId;
        this.scoringCriteria = scoringCriteria;
        this.questionType = questionType instanceof QuestionType ? questionType : QuestionType.fromApi(questionType);
        // Stage 2 strategies
        this.strategies = strategies.map((s) => (s instanceof Strategy ? s : Strategy.fromApi(s)));
        this.artifacts = artifacts.map((a) => (a instanceof Artifact ? a : Artifact.fromApi(a)));
    }

    static fromApi(json) {
        return new Question(json);
    }

    get context() {
        return {
            category: this.category,
            topic: this.topic,
            difficulty: this.difficulty,
            title: this.title,
            kind: this.kind,
            brief: this.brief,
            instructions: this.instructions,
            artifacts_note: this.artifactNotes
        };
    }

    // Stage 2 + Stage 3 + Stage 4
    get maxPoints() {
        return STAGE_POINTS * 3;
    }

    getPrompt() {
        return this.prompt;
    }

    getStrategies() {
        return this.strategies;
    }

    getArtifacts(type) {
        return type ? this.artifacts.filter((a) => a.type === type) : this.artifacts;
    }

    findStrategy(optionKey) {
        if (!optionKey) return null;
        const key = String(optionKey).toUpperCase();
        return this.strategies.find((s) => s.optionKey === key) ?? null;
    }

    // From the Jomini Library Brainstorming gooodnotes, optimal strategy is defined by us with ranked values.
    get optimalStrategy() {
        return this.strategies.reduce((best, s) => (!best || s.points > best.points ? s : best), null);
    }

    resolvePath(optionKey, path = []) {
        if (!path?.length) return { nodes: [], errors: [] };
        let node = this.findStrategy(optionKey);
        if (!node) return { nodes: [], errors: ["Sub-strategies were sent without a valid strategy."] };
        const nodes = [];
        for (const key of path) {
            const child = node.findChild(key);
            if (!child) return { nodes, errors: [`'${key}' is not a sub-strategy of '${node.optionKey}'.`] };
            nodes.push(child);
            node = child;
        }
        return { nodes, errors: [] };
    }

    decisionOwner(optionKey, path = []) {
        const { nodes, errors } = this.resolvePath(optionKey, path);
        if (errors.length) return null;
        return nodes[nodes.length - 1] ?? this.findStrategy(optionKey);
    }

    // Problems with a Choice for this question check (empty = valid)
    validateAnswer(choice) {
        const errors = [];
        const strategy = this.findStrategy(choice.selectedOption);
        if (choice.selectedOption && !strategy) {
            errors.push(`Unknown strategy '${choice.selectedOption}'.`);
        }
        errors.push(...this.resolvePath(choice.selectedOption, choice.path).errors);
        const owner = this.decisionOwner(choice.selectedOption, choice.path);
        for (const { stepId } of choice.decisions ?? []) {
            if (!owner?.findStep(stepId)) {
                errors.push(`Step ${stepId} does not belong to the selected strategy.`);
            }
        }
        if (this.questionType) {
            errors.push(...this.questionType.validateInput(choice));
        }
        return errors;
    }

    scoreStages(choice) {
        const result = (stage, ratios = null, applicable = true) => {
            if (!applicable) return { stage, score: 1, grade: "A", points: STAGE_POINTS, decisions: 0 };
            if (!ratios?.length) return { stage, score: 0, grade: "", points: 0, decisions: 0 };
            const score = ratios.reduce((a, b) => a + b, 0) / ratios.length;
            const { letter, points } = gradeFor(score);
            return { stage, score: Math.round(score * 1000) / 1000, grade: letter, points, decisions: ratios.length };
        };

        const strategy = choice ? this.findStrategy(choice.selectedOption) : null;
        const { nodes } = choice ? this.resolvePath(choice.selectedOption, choice.path) : { nodes: [] };

        const stage2 = result(2, strategy ? [rankRatio(strategy, this.strategies)] : []);

        let stage3;
        if (!strategy) stage3 = result(3);
        else if (strategy.isLeaf) stage3 = result(3, null, false);
        else {
            let parent = strategy;
            const ratios = nodes.map((node) => {
                const ratio = rankRatio(node, parent.children);
                parent = node;
                return ratio;
            });
            stage3 = result(3, ratios);
        }

        const owner = nodes[nodes.length - 1] ?? strategy;
        let stage4;
        if (!owner || !owner.isLeaf) stage4 = result(4);
        else if (owner.steps.length === 0) stage4 = result(4, null, false);
        else {
            const picked = choice.decisions ?? [];
            const ratios = owner.steps.map((step) => {
                const pick = picked.find((d) => d.stepId === step.stepId);
                const option = pick && step.options.find((o) => o.optionId === pick.optionId);
                return option ? rankRatio(option, step.options) : 0;
            });
            stage4 = result(4, picked.length ? ratios : []);
        }

        return [stage2, stage3, stage4];
    }

    scoreChoice(choice) {
        if (!choice) return 0;
        return this.scoreStages(choice).reduce((sum, stage) => sum + stage.points, 0);
    }
}
