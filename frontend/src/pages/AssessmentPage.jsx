// Purpose: this is the page that shows up after you click on a test in the sidebar

import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import AppShell from "../components/app/AppShell";
import { LibrarySidebar } from "../components/app/Sidebar";
import { QuestionRow } from "../components/app/QuestionBank";
import { RunRow } from "../components/app/Rows";
import { useAuth } from "../context/AuthContext";
import { useLibrary } from "../context/LibraryContext";
import { getTest, getTestRuns } from "../services/api";
import { categoryName, estimateLabel } from "../lib/library";
import { questionPage, scoreReportPage } from "../models/pages";
import playButton from "../assets/figma/play-green-hover.svg";
import optionsIcon from "../assets/figma/options-xs.svg";

function AssessmentHero({test, questionCount, onPlay}){
    return(
        <div className="shell-hero page-hero">
            <p className="page-hero__eyebrow">Assessment</p>
            <h1 className="page-hero__title page-hero__title--xl">{test.title}</h1>
            <p className="page-hero__meta">
                <span>
                    Made by <strong>{test.author}</strong>
                </span>
                <span className="muted">{estimateLabel(questionCount)}</span>
            </p>
            <div className="assessment-actions" style={{ marginTop: 13 }}>
                <button type="button" className="play-button" onClick={onPlay} aria-label="Start assessment">
                    <img src={playButton} alt="" />
                </button>
                {/* currently does nothin, add functionality later */}
                <button type="button" className="options-button" aria-label="More options" title="More options">
                    <img src={optionsIcon} alt="" />
                </button>
            </div>
        </div>
    );
}

function useRuns(testId){
    const {getToken} = useAuth();
    const [state, setState] = useState({forTestId: null, runs: [], error: ""});
    useEffect(() => {
        if (!testId) return undefined;
        let cancelled = false;
        (async () => {
            try{
                const token = await getToken();
                const runs = await getTestRuns(testId, token);
                if(!cancelled) setState({forTestId: testId, runs, error: ""});
            }
            catch(err){
                if(!cancelled) setState({forTestId: testId, runs: [], error: err.message});
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [testId, getToken]);

    const loading = state.forTestId !== testId;
    return{
        runs: loading ? null : state.runs,
        error: loading ? "" : state.error
    };
}

export default function AssessmentPage(){
    const {assessmentId} = useParams();
    const {tests, getTest, getQuestion, loading} = useLibrary();
    const navigate = useNavigate();
    const test = getTest(assessmentId);
    const {runs, error: runsError} = useRuns(test?.testId);

    if(loading){
        return(
            <AppShell theme="dark" sidebar={<LibrarySidebar tests={tests} />}>
                <p className="panel-status">Loading...</p>
            </AppShell>
        );
    }
    if(!test){
        return <Navigate to="/library" replace />
    }

    const questions = test.getQuestions(getQuestion);
    const groups = new Map();
    questions.forEach((q) => {
        if(!groups.has(q.category)) groups.set(q.category, []);
        groups.get(q.category).push(q)
    })

    return(
        <AppShell
            theme="dark"
            sidebar={<LibrarySidebar tests={tests} />}
            hero={
                <AssessmentHero
                    test={test}
                    questionCount={questions.length}
                    onPlay={() => questionPage.navigateTo(navigate, { assessmentId: test.testId, questionIndex: 1 })}
                />
            }
        >
            <div className="question-bank">
                <div className="bank-column">
                    {[...groups.entries()].map(([category, list]) => (
                        <section key={category} aria-label={categoryName(category)}>
                            <h2 className="bank-label">{categoryName(category)}</h2>
                            {list.map((question) => (
                                <QuestionRow
                                    key={question.questionId}
                                    number={questions.indexOf(question) + 1}
                                    question={question}
                                />
                            ))}
                        </section>
                    ))}
                </div>
                <section className="bank-column bank-column--wide" aria-label="Runs">
                    <h2 className="bank-label">Runs</h2>
                    {runs === null ? (
                        <p className="panel-status">Loading runs…</p>
                    ) : runsError ? (
                        <p className="panel-status" role="alert">
                            {runsError}
                        </p>
                    ) : runs.length === 0 ? (
                        <p className="panel-status">No runs yet. Press play to take this assessment.</p>
                    ) : (
                        runs.map((run, i) => (
                            <RunRow
                                key={run.runId}
                                run={run}
                                number={runs.length - i}
                                to={scoreReportPage.buildPath({ assessmentId: test.testId, runId: run.runId })}
                            />
                        ))
                    )}
                </section>
            </div>
        </AppShell>
    );
}