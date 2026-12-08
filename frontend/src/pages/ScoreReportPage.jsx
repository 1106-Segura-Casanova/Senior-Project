// Purpose: Score report page from GET /api/runs/{id}.
import {useState} from "react";
import {Navigate, useParams} from "react-router-dom";

import AppShell from "../components/app/AppShell";
import {LibrarySidebar} from "../components/app/Sidebar";
import {ScoreRow} from "../components/app/Rows";
import {StageNotes} from "../components/app/Stage";
import Button from "../components/ui/Button";
import {useLibrary} from "../context/LibraryContext";
import {useRunReport} from "../hooks/useRunReport";
import {formatRunDate} from "../lib/library";
import {reviewQuestionPage} from "../models/pages";

function ScoreCard({ label, value, meta, pct, final = false }){
    return(
        <div className={`score-card${final ? " score-card--final" : ""}`}>
            <p className="score-card__label">{label}</p>
            <p className="score-card__value">{value}</p>
            <p className="score-card__meta">{meta}</p>
            <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="progress__bar" style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

export default function ScoreReportPage(){
    const {assessmentId, runId} = useParams();
    const {tests} = useLibrary();
    const {run, loading, error} = useRunReport(runId);
    const [graderNotes, setGraderNotes] = useState("");

    if (loading){
        return(
            <AppShell theme="light" sidebar={<LibrarySidebar tests={tests} />}>
                <p className="panel-status">Loading score report…</p>
            </AppShell>
        );
    }

    if (!run || run.testId !== assessmentId){
        return <Navigate to={`/assessments/${assessmentId}`} replace state={{error}} />;
    }

    return(
        <AppShell
            theme="light"
            sidebar={<LibrarySidebar tests={tests} />}
            hero={
                <div className="shell-hero page-hero">
                    <p className="page-hero__eyebrow">Assessment results</p>
                    <h1 className="page-hero__title page-hero__title--xl">{run.testTitle}</h1>
                    <p className="page-hero__meta" style={{ marginTop: 10 }}>
                        <span>
                            {`Completed ${formatRunDate(run.endTime)}  ·  ${run.questionScores.length} questions  ·  Graded by ${run.grader}`}
                        </span>
                    </p>
                    <div className="page-hero__action page-hero__action--back">
                        <Button variant="card" to={`/assessments/${run.testId}`}>
                            {"←  Back to playlist"}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="score-report">
                <div className="score-summary">
                    <ScoreCard
                        final
                        label="Final score"
                        value={`${run.score} / ${run.maxScore}`}
                        meta={`${run.pct}%  ·  ${run.grade ? `Grade ${run.grade}` : run.level}`}
                        pct={run.pct}
                    />
                    {run.categories.map((category) => (
                        <ScoreCard
                            key={category.name}
                            label={category.name}
                            value={`${category.score} / ${category.max}`}
                            meta={`${category.questions} question${category.questions === 1 ? "" : "s"}  ·  ${category.pct}%`}
                            pct={category.pct}
                        />
                    ))}
                </div>

                <h2 className="score-report__heading">Question scores (Stage 2 + 3 + 4, five points each)</h2>

                <div className="score-rows">
                    {run.questionScores.map((entry, i) => (
                        <ScoreRow
                            key={entry.question.questionId}
                            index={i + 1}
                            question={entry.question}
                            score={entry.score}
                            max={entry.max}
                            to={reviewQuestionPage.buildPath({
                                assessmentId: run.testId,
                                runId: run.runId,
                                questionIndex: i + 1
                            })}
                        />
                    ))}
                </div>

                <StageNotes
                    label="Grader notes"
                    value={graderNotes}
                    onChange={setGraderNotes}
                    placeholder="Add notes for the candidate — strengths, gaps, and what to practice next…"
                />
            </div>
        </AppShell>
    );
}
