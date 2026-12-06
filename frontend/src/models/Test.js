// Purpose: test class manages the test's title, description, and the list of question ids in order. It can add/remove/reorder questions and validate the input. 

export class Test {
    constructor({ testId = null, title = "", description = "", createdBy = null, author = "", questionIds = [] }) {
        this.testId = testId;
        this.title = title;
        this.description = description;
        this.createdBy = createdBy;
        this.author = author;
        this.questionIds = [...questionIds];
    }

    static fromApi(json) {
        return new Test(json);
    }

    // Returns a updated copy so React can render the changes 
    clone(changes = {}) {
        return new Test({ ...this, ...changes });
    }

    addQuestion(questionOrId, position = null) {
        const id = Number(questionOrId?.questionId ?? questionOrId);
        if (!Number.isInteger(id) || this.questionIds.includes(id)) return this;
        const ids = [...this.questionIds];
        if (position === null || position >= ids.length) ids.push(id);
        else ids.splice(Math.max(position, 0), 0, id);
        return this.clone({ questionIds: ids });
    }

    removeQuestion(questionOrId) {
        const id = Number(questionOrId?.questionId ?? questionOrId);
        return this.clone({ questionIds: this.questionIds.filter((x) => x !== id) });
    }

   
    reorderQuestions(questionIds) {
        const wanted = questionIds.map(Number).filter((id) => this.questionIds.includes(id));
        const rest = this.questionIds.filter((id) => !wanted.includes(id));
        return this.clone({ questionIds: [...wanted, ...rest] });
    }

    getQuestions(bank) {
        const lookup = typeof bank === "function" ? bank : (id) => bank?.find((q) => q.questionId === id) ?? null;
        return this.questionIds.map((id) => lookup(id)).filter(Boolean);
    }

    get questionCount() {
        return this.questionIds.length;
    }


    toPayload() {
        return { title: this.title.trim(), description: this.description, questionIds: this.questionIds };
    }
}
