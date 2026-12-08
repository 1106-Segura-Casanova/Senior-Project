// Purpose: Review question page with all four stages expanded,
//  the candidate's Choice shown displayed in filled green, and each stage's score.
import {Navigate, useParams} from "react-router-dom";

import AppShell from "../components/app/AppShell";
import {AssessmentSidebar} from "../components/app/Sidebar";
import {
    Stage,
    DCSnapshot,
    ArtifactTile,
    StageNotes,
    StrategyOption,
    SubStrategyRow,
    StageScore,
    DecisionStep,
    DecisionArrow
} from "../components/app/Stage";
import Button from "../components/ui/Button";
import {useLibrary} from "../context/LibraryContext";
import {useRunReport} from "../hooks/useRunReport";
import {categoryName} from "../lib/library";
import {Choice} from "../models/Choice";
import {reviewQuestionPage, scoreReportPage} from "../models/pages";

export default function ReviewQuestionPage(){
    const {assessmentId, runId, questionIndex} = useParams();
    const {getTest, loading: libraryLoading} = useLibrary();
    const {run, loading} = useRunReport(runId);

    const test = getTest(assessmentId);
    const index = Number(questionIndex);

    if (loading || libraryLoading){
        return (
            <AppShell theme="light" sidebar={null}>
                <p className="panel-status">Loading review…</p>
            </AppShell>
        );
    }

    if (!test) return <Navigate to="/library" replace />;

    const entry = run && run.testId === assessmentId ? run.questionScores[index - 1] : null;
    if (!entry) return <Navigate to={'/assessments/${test.testId}'} replace />;

    const question = entry.question;
    const questions = run.questionScores.map((e) => e.question);
    const choice = run.getChoice(question.questionId) ?? new Choice({ questionId: question.questionId });
    const optimal = question.optimalStrategy;
    const pickedStrategy = question.findStrategy(choice.selectedOption);
    const {nodes: pathNodes} = question.resolvePath(choice.selectedOption, choice.path);
    const reached = pathNodes[pathNodes.length - 1] ?? pickedStrategy;
    const stage3Rows = pickedStrategy ? [pickedStrategy, ...pathNodes].filter((node) => !node.isLeaf) : [];
    const stageScore = (n) => (entry.stages ?? []).find((s) => s.stage === n);
    const maxStrategyPoints = Math.max(0, ...question.getStrategies().map((s) => s.points));
    const resultsPath = scoreReportPage.buildPath({assessmentId: test.testId, runId: run.runId});
    const linkFor = (i) => reviewQuestionPage.buildPath({assessmentId: test.testId, runId: run.runId, questionIndex: i});

    return (
        <AppShell
            theme="light"
            sidebar={<AssessmentSidebar test={test} questions={questions} currentIndex={index} linkFor={linkFor} />}
            hero={
                <div className="shell-hero page-hero">
                    <p className="page-hero__eyebrow">
                        {`Review  ·  Question ${index} of ${questions.length}  ·  ${categoryName(question.category)}`}
                    </p>
                    <h1 className="page-hero__title page-hero__title--lg">{question.title || question.getPrompt()}</h1>
                    <p className="page-hero__meta" style={{ marginTop: 10 }}>
                        <span>
                            <strong>
                                Score: {entry.score} / {entry.max}
                            </strong>
                            {"  ·  Graded review"}
                        </span>
                    </p>
                    <div className="page-hero__action page-hero__action--back-review">
                        <Button variant="card" to={resultsPath}>
                            {"←  Back to results"}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="stages">
                <Stage eyebrow="Stage 1" title="The Situation and the Data" collapsible={false}>
                    {question.getArtifacts("snapshot").length > 0 && (
                        <div className="snapshots">
                            {question.getArtifacts("snapshot").map((artifact) => (
                                <DCSnapshot key={artifact.artifactId} snapshot={artifact.getContent()} />
                            ))}
                        </div>
                    )}
                    <p className="stage__paragraph">{question.brief}</p>
                    {question.instructions && (
                        <p className="stage__paragraph">
                            <strong>Instructions:</strong> {question.instructions}
                        </p>
                    )}
                    {question.artifactNotes && (
                        <p className="stage__paragraph">
                            <strong>Artifacts provided:</strong> {question.artifactNotes}
                        </p>
                    )}
                    {question.getArtifacts("image").length > 0 && (
                        <div className="artifacts">
                            {question.getArtifacts("image").map((artifact) => (
                                <ArtifactTile key={artifact.artifactId} artifact={artifact} />
                            ))}
                        </div>
                    )}
                    <StageNotes label="Candidate notes" value={choice.observationsText} readOnly />
                </Stage>

                <Stage eyebrow="Stage 2" title="Choose a Strategy" collapsible={false}>
                    <div className="strategies">
                        {question.getStrategies().map((strategy) => {
                            const isPick = strategy.optionKey === choice.selectedOption;
                            const isOptimal = strategy.optionKey === optimal?.optionKey;
                            const points = `${strategy.points} of ${maxStrategyPoints} pts`;
                            return (
                                <StrategyOption
                                    key={strategy.optionKey}
                                    strategy={strategy}
                                    selected={isPick}
                                    optimal={isOptimal}
                                    label={[isPick ? "Their pick" : isOptimal ? "Optimal" : "", points]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    disabled
                                />
                            );
                        })}
                    </div>

                    {optimal && question.scoringCriteria?.explanation && (
                        <div className="optimal-note">
                            <p className="optimal-note__title">Why {optimal.label} is optimal</p>
                            <p className="optimal-note__body">{question.scoringCriteria.explanation}</p>
                        </div>
                    )}

                    <StageScore result={stageScore(2)} />
                    <StageNotes label="Candidate notes" value={choice.justificationText} readOnly />
                </Stage>

                <Stage
                    eyebrow="Stage 3"
                    title={pickedStrategy ? 'Strategy Implementations - ${pickedStrategy.label}' : "Strategy Implementations"}
                    collapsible={false}
                >
                    {!pickedStrategy && <p className="stage__paragraph">No strategy was picked.</p>}
                    {pathNodes.length > 0 && (
                        <p className="stage-path">Their path: {[pickedStrategy.optionKey, ...choice.path].join("  →  ")}</p>
                    )}
                    {stage3Rows.map((node, depth) => (
                        <SubStrategyRow key={node.optionKey} parent={node} selectedKey={choice.path[depth]} readOnly showPoints />
                    ))}
                    <StageScore result={stageScore(3)} />
                    <StageNotes label="Candidate notes" value={choice.implementationText} readOnly />
                </Stage>

                <Stage
                    eyebrow="Stage 4"
                    title={reached?.isLeaf ? 'Execute the Strategy - ${reached.label}' : "Execute the Strategy"}
                    collapsible={false}
                >
                    {!reached?.isLeaf && <p className="stage__paragraph">The branch was not finished.</p>}
                    <div className="decisions">
                        {(reached?.isLeaf ? reached.getSteps() : []).map((step) => (
                            <div key={step.stepId} style={{ display: "contents" }}>
                                <DecisionStep step={step} value={choice.getDecision(step.stepId)} readOnly />
                                <DecisionArrow />
                            </div>
                        ))}
                    </div>
                    <StageScore result={stageScore(4)} />
                    <StageNotes label="Candidate notes" value={choice.answerText} readOnly />
                </Stage>
            </div>
        </AppShell>
    );
}
