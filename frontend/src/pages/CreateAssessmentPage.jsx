// Purpose: mostly handle the functionality of creating a test (dragging n dropping)

import {useCallback, useState} from "react";
import {useNavigate} from "react-router-dom";
import AppShell from "../components/app/AppShell";
import {CreateSidebar} from "../components/app/Sidebar";
import QuestionBank from "../components/app/QuestionBank";
import {useLibrary} from "../context/LibraryContext";
import {Test} from "../models/Test";
import {assessmentPage} from "../models/pages";
import {LibraryHero} from "./LibraryPage";

export default function CreateAssessmentPage(){
    const {addTest, getQuestion} = useLibrary();
    const navigate = useNavigate();
    const [draft, setDraft] = useState(() => new Test({}));
    const [isOver, setIsOver] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const addQuestion = useCallback(
        (id) => {
            const question = getQuestion(id);
            if(!question) return;
            setDraft((current) => current.addQuestion(question));
        },
        [getQuestion]
    )
    function removeQuestion(id){
        setDraft((current) => current.removeQuestion(question));
    }

    function handDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy"; // we wanna put a copy of hte question into a test
        if(!isOver) setIsOver(true);
    }
    function handleDragLeave(event){
        if(!event.currentTarget.contains(event.relatedTarget)) setIsOver(false);
    }
    function handleDrop(event){
        event.preventDefault();
        setIsOver(false);
        addQuestion(event.dataTransfer.getData("text/plain"));
    }

    async function handleDone(){
        setSaving(true);
        setError("");
        try{
            const created = await addTest(draft);
            assessmentPage.navigateTo(navigate, {assessmentID: created.testID});
        }
        catch(err){
            setError(err.message || "Could not save the assessment");
            setSaving(false);

        }
    }

    return (
        <AppShell
            theme="dark"
            sidebar={
                <CreateSidebar
                    draft={draft}
                    onTitleChange={(title) => setDraft((current) => current.clone({ title }))}
                    onRemove={removeQuestion}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    isOver={isOver}
                    onDone={handleDone}
                    error={error}
                    busy={saving}
                />
            }
            hero={<LibraryHero />}
        >
            <QuestionBank interactive addedIds={draft.questionIds} onAdd={addQuestion} />
        </AppShell>
    );
}