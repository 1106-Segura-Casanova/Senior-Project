// Purpose: Strategy class, which is a node in a tree of strategies for a question. A strategy has a name, description, expected tradeoffs, and points. It may have children (sub-strategies) and steps (Stage 4). See the Jomini Library Brainstroming Goodnotes for the details of how it is used in our test.

export class Strategy {
    constructor({
        strategyId,
        questionId,
        parentId = null,
        optionKey,
        name,
        description = "",
        expectedTradeoffs = "",
        points = 0,
        children = [],
        steps = []
    }) {
        this.strategyId = strategyId;
        this.questionId = questionId;
        this.parentId = parentId;
        this.optionKey = optionKey; 
        this.name = name;
        this.description = description;
        this.expectedTradeoffs = expectedTradeoffs;

        // the rank of the strategy in its depth level 
        this.points = Number(points ?? 0); 

        // Stage 3: the sub-strategies shown as buttons 
        this.children = (children ?? []).map((c) => (c instanceof Strategy ? c : Strategy.fromApi(c)));


        // Stage 4 steps 
        this.steps = [...(steps ?? [])].sort((a, b) => a.stepNumber - b.stepNumber);
    }

    getChildren() {
        return this.children;
    }

    findChild(optionKey) {
        if (!optionKey) return null;
        const key = String(optionKey).toUpperCase();
        return this.children.find((c) => c.optionKey === key) ?? null;
    }

    get isLeaf() {
        return this.children.length === 0;
    }

    getSteps() {
        return this.steps;
    }

    findStep(stepId) {
        if (stepId == null) return null;
        return this.steps.find((s) => s.stepId === Number(stepId)) ?? null;
    }

    findOption(stepId, optionId) {
        if (optionId == null || optionId === "") return null;
        return this.findStep(stepId)?.options.find((o) => o.optionId === Number(optionId)) ?? null;
    }

    static fromApi(json) {
        return new Strategy(json);
    }

    get label() {
        return `${this.optionKey}. ${this.name}`;
    }

    getDescription() {
        return this.description;
    }

    getTradeoffs() {
        return this.expectedTradeoffs;
    }
}
