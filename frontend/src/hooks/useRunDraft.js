// Purpose: keep a candidate's in progress test choices 
// across its question pages, in the session storage Resource,
// so Submit can send every answered question.
import {useCallback, useState} from "react";
import {TestRun} from "../models/TestRun";
import {Choice} from "../models/Choice";
import {sessionStore} from "../models/Resource";

const PREFIX = "jomini.run-draft.";

function storageKey(testId){
    return `${PREFIX}${testId}`;
}

function readDraft(testId){
    const stored = sessionStore.execute("get", storageKey(testId));
    if (stored && stored.testId === testId) return TestRun.fromJSON(stored);
    return TestRun.startRun(testId);
}

export function clearRunDraft(testId){
    sessionStore.execute("remove", storageKey(testId));
}

export function useRunDraft(testId){
    const [run, setRun] = useState(() => {
        const initial = readDraft(testId);
        sessionStore.execute("set", storageKey(testId), initial.toJSON());
        return initial;
    });

    const getChoice = useCallback(
        (questionId) => run.getChoice(questionId) ?? new Choice({questionId: Number(questionId)}),
        [run]
    );

    const setChoice = useCallback(
        (questionId, update) => {
            setRun((current) => {
                const previous = current.getChoice(questionId) ?? new Choice({questionId: Number(questionId)});
                const next = current.submitAnswer(typeof update === "function" ? update(previous) : update);
                sessionStore.execute("set", storageKey(testId), next.toJSON());
                return next;
            });
        },
        [testId]
    );

    const clear = useCallback(() => clearRunDraft(testId), [testId]);
    return {run, getChoice, setChoice, clear};
}
