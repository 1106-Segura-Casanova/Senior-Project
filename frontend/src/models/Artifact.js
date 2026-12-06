// Purpose: Responsible for our artficats in stage 1. This will display bill of ladings, maps, dashboards, inventory snapshots, etc. The artifacts are the realistics data a person would have when encountering this problem. 

export const ARTIFACT_TYPES = ["snapshot", "document", "image", "link"];

export class Artifact {
    constructor({ artifactId, questionId, type, fileLocation = null, metadata = {} }) {
        this.artifactId = artifactId;
        this.questionId = questionId;
        this.type = type;
        this.fileLocation = fileLocation;
        this.metadata = metadata;
    }

    static fromApi(json) {
        return new Artifact(json);
    }

    getMetadata() {
        return this.metadata ?? {};
    }

    getContent() {
        const content = { ...this.getMetadata() };
        if (this.fileLocation) content.fileLocation = this.fileLocation;
        return content;
    }

    validateFormat() {
        return ARTIFACT_TYPES.includes(this.type);
    }
}
