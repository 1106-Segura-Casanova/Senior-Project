// Purpose: Choice is the user input we get when answering, a choice has the strategy from stage 2, then the stage 3 substrategiex and the stage 4 decisions.

// Keeps only { stepId, optionId } 
function normalizeDecisions(decisions) {
    return (decisions ?? [])
        .filter((d) => d && typeof d === "object" && d.stepId != null && d.optionId != null)
        .map((d) => ({ stepId: Number(d.stepId), optionId: Number(d.optionId) }));
}

export class Choice {
    constructor({
        choiceId = null,
        questionId,
        strategyId = null,
        selectedOption = "",
        path = [], 
        observationsText = "", 
        justificationText = "", 
        implementationText = "", 
        answerText = "", 
        decisions = [] 
    }) {
        this.choiceId = choiceId;
        this.questionId = questionId;
        this.strategyId = strategyId;
        this.selectedOption = selectedOption ?? "";
        this.path = (path ?? []).map((key) => String(key).toUpperCase());
        this.observationsText = observationsText ?? "";
        this.justificationText = justificationText ?? "";
        this.implementationText = implementationText ?? "";
        this.answerText = answerText ?? "";
        this.decisions = normalizeDecisions(decisions);
    }

    static fromApi(json) {
        return new Choice(json);
    }

    static fromJSON(json) {
        return new Choice(json);
    }

    // Returns a changed copy so Reactupdates
    clone(changes = {}) {
        return new Choice({ ...this, ...changes });
    }

    // Switching to a different strategy clears Stages 3 and 4, since they branch from the old one
    selectOption(optionKey, strategy = null) {
        const selectedOption = optionKey ? String(optionKey).toUpperCase() : "";
        const same = selectedOption === this.selectedOption;
        return this.clone({
            selectedOption,
            strategyId: strategy?.strategyId ?? null,
            path: same ? this.path : [],
            decisions: same ? this.decisions : []
        });
    }

    selectSubStrategy(depth, optionKey) {
        const key = String(optionKey).toUpperCase();
        const path = [...this.path.slice(0, depth), key];
        const same = path.length === this.path.length && path.every((k, i) => k === this.path[i]);
        return this.clone({ path, decisions: same ? this.decisions : [] });
    }

    setImplementation(text) {
        return this.clone({ implementationText: text ?? "" });
    }

    setAnswerText(text) {
        return this.clone({ answerText: text ?? "" });
    }

    setJustification(text) {
        return this.clone({ justificationText: text ?? "" });
    }

    setObservations(text) {
        return this.clone({ observationsText: text ?? "" });
    }


    setDecision(stepId, optionId) {
        const others = this.decisions.filter((d) => d.stepId !== Number(stepId));
        if (optionId === "" || optionId == null) return this.clone({ decisions: others });
        return this.clone({ decisions: [...others, { stepId: Number(stepId), optionId: Number(optionId) }] });
    }

    // The optionId picked at StepID
    getDecision(stepId) {
        return this.decisions.find((d) => d.stepId === Number(stepId))?.optionId ?? null;
    }

    validate(question = null) {
        if (!question) return [];
        return question.validateAnswer(this);
    }

    isEmpty() {
        return (
            !this.selectedOption &&
            this.path.length === 0 &&
            !this.observationsText.trim() &&
            !this.justificationText.trim() &&
            !this.implementationText.trim() &&
            !this.answerText.trim() &&
            this.decisions.length === 0
        );
    }

    toPayload() {
        return {
            questionId: this.questionId,
            selectedOption: this.selectedOption || null,
            path: [...this.path],
            observationsText: this.observationsText,
            justificationText: this.justificationText,
            implementationText: this.implementationText,
            answerText: this.answerText,
            decisions: this.decisions.map(({ stepId, optionId }) => ({ stepId, optionId }))
        };
    }

    toJSON() {
        return { ...this };
    }
}
