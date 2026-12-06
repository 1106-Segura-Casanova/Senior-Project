// Purpose: Added varieties for question bank through additional question types. Extension of the question class. 

export class QuestionType {
    constructor({ questionTypeId, typeName, inputFormat = {}, validationRules = {} }) {
        this.questionTypeId = questionTypeId;
        this.typeName = typeName;
        this.inputFormat = inputFormat;
        this.validationRules = validationRules;
    }

    static fromApi(json) {
        return json ? new QuestionType(json) : null;
    }

    getTypeName() {
        return this.typeName;
    }

    // The stages the question page gets rendered to
    renderInput() {
        return this.inputFormat?.stages ?? [];
    }


    validateInput(answer = {}) {
        const rules = this.validationRules ?? {};
        const errors = [];

        if (rules.strategy_required && !(answer.selectedOption ?? "").trim()) {
            errors.push("A strategy must be selected.");
        }

        const decisions = answer.decisions ?? [];
        if (rules.decision_count != null && decisions.length > rules.decision_count) {
            errors.push(`At most ${rules.decision_count} decisions are allowed.`);
        }

        const maxLength = rules.max_notes_length;
        if (maxLength != null) {
            for (const field of ["observationsText", "justificationText", "implementationText", "answerText"]) {
                if ((answer[field] ?? "").length > maxLength) {
                    errors.push(`${field} is longer than ${maxLength} characters.`);
                }
            }
        }

        return errors;
    }
}
