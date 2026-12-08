// Purpose: Question page with stages included
// stages are collapsible
// Stage 3 shows one row of sub-strategy buttons per level until a leaf is reached;
// Stage 4 shows that leaf's decision steps.
// The candidate's answers are Choices on a draft TestRun kept per test while
// moving between questions; Submit POSTs the run and opens its score report.
// the candidate/run details popup appears.
import {useState} from "react";
import {Navigate, useNavigate, useParams} from "react-router-dom";

import AppShell from "../components/app/AppShell";
import {AssessmentSidebar} from "../components/app/Sidebar";
import {
    Stage,
    DCSnapshot,
    ArtifactTile,
    StageNotes,
    StrategyOption,
    SubStrategyRow,
    DecisionStep,
    DecisionArrow
} from "../components/app/Stage";
import DetailsModal from "../components/app/DetailsModal";
import Button from "../components/ui/Button";
import {useLibrary} from "../context/LibraryContext";
import {useAuth} from "../context/AuthContext";
import {useRunDraft} from "../hooks/useRunDraft";
import {createTestRun} from "../services/api";
import {categoryName} from "../lib/library";
import {questionPage, scoreReportPage} from "../models/pages";

// Keyed by question so stage open/closed state resets when moving between questions.
export default function QuestionPage(){
    const { assessmentId, questionIndex } = useParams();
    return <QuestionView key={`${assessmentId}:${questionIndex}`} />;
}

function QuestionView(){
    const {assessmentId, questionIndex} = useParams();
    const {getTest, getQuestion, loading} = useLibrary();
    const {displayName, user, getToken} = useAuth();
    const navigate = useNavigate();
    const {run, getChoice, setChoice, clear} = useRunDraft(assessmentId);

    const test = getTest(assessmentId);
    const index = Number(questionIndex);
    const questions = test ? test.getQuestions(getQuestion) : [];
    const question = questions[index - 1];

    const [openStages, setOpenStages] = useState({ 1: true, 2: false, 3: false, 4: false });
    const [showDetails, setShowDetails] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    if (loading){
        return(
            <AppShell theme="light" sidebar={null}>
                <p className="panel-status">Loading…</p>
            </AppShell>
        );
    }

    if (!test || !question){
        return <Navigate to={test ? `/assessments/${test.testId}` : "/library"} replace />;
    }

    const choice = getChoice(question.questionId);
    const strategies = question.getStrategies();
    const snapshots = question.getArtifacts("snapshot");
    const images = question.getArtifacts("image");

    // Stage 3 branches from the strategy picked in Stage 2; Stage 4 is multiple choice based on final selection
    const selectedStrategy = question.findStrategy(choice.selectedOption);
    const {nodes: pathNodes} = question.resolvePath(choice.selectedOption, choice.path);
    const reached = pathNodes[pathNodes.length - 1] ?? selectedStrategy;
    const stage3Rows = selectedStrategy ? [selectedStrategy, ...pathNodes].filter((node) => !node.isLeaf) : [];
    const leafReached = Boolean(reached?.isLeaf);
    const decisionSteps = leafReached ? reached.getSteps() : [];
    const linkFor = (i) => questionPage.buildPath({assessmentId: test.testId, questionIndex: i});

    function toggleStage(n){
        setOpenStages((s) => ({ ...s, [n]: !s[n] }));
    }

    function update(fn){
        setChoice(question.questionId, fn);
    }

    async function finish(candidate){
        setShowDetails(false);
        setSubmitting(true);
        setSubmitError("");
        try {
            const token = await getToken();
            const submitted = await createTestRun(test.testId, run.toPayload(candidate), token);
            clear();
            scoreReportPage.navigateTo(navigate, {assessmentId: test.testId, runId: submitted.runId});
        } catch (err){
            setSubmitError(err.message || "Could not submit this run.");
            setSubmitting(false);
        }
    }

    return(
        <AppShell
            theme="light"
            sidebar={<AssessmentSidebar test={test} questions={questions} currentIndex={index} linkFor={linkFor} />}
            hero={
                <div className="shell-hero page-hero">
                    <p className="page-hero__eyebrow">
                        {`Question ${index} of ${questions.length}  ·  ${categoryName(question.category)}`}
                    </p>
                    <h1 className="page-hero__title page-hero__title--lg">{question.title || question.getPrompt()}</h1>
                    <p className="page-hero__meta" style={{ marginTop: 10 }}>
                        <span>
                            <strong>{test.title}</strong>
                            {'  ·  ${question.kind || question.questionType?.getTypeName() || ""}'}
                        </span>
                    </p>
                    <div className="page-hero__action page-hero__action--submit">
                        <Button variant="accent" onClick={() => setShowDetails(true)} disabled={submitting}>
                            {submitting ? "Submitting…" : "Submit"}
                        </Button>
                    </div>
                </div>
            }
        >
            {submitError && (
                <p className="panel-status" role="alert">
                    {submitError}
                </p>
            )}

            <div className="stages">
                <Stage
                    eyebrow="Stage 1"
                    title="The Situation and the Data"
                    open={openStages[1]}
                    onToggle={() => toggleStage(1)}
                >
                    {snapshots.length > 0 && (
                        <div className="snapshots">
                            {snapshots.map((artifact) => (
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
                    {images.length > 0 && (
                        <div className="artifacts">
                            {images.map((artifact) => (
                                <ArtifactTile key={artifact.artifactId} artifact={artifact} />
                            ))}
                        </div>
                    )}
                    <StageNotes
                        value={choice.observationsText}
                        onChange={(v) => update((c) => c.setObservations(v))}
                        placeholder="Note key numbers, risks, or questions about the data…"
                    />
                </Stage>

                <Stage eyebrow="Stage 2" title="Choose a Strategy" open={openStages[2]} onToggle={() => toggleStage(2)}>
                    <div className="strategies">
                        {strategies.map((strategy) => (
                            <StrategyOption
                                key={strategy.optionKey}
                                strategy={strategy}
                                selected={choice.selectedOption === strategy.optionKey}
                                onSelect={(key) => update((c) => c.selectOption(key, strategy))}
                            />
                        ))}
                    </div>
                    <StageNotes
                        value={choice.justificationText}
                        onChange={(v) => update((c) => c.setJustification(v))}
                        placeholder="Explain your choice and your confidence…"
                    />
                </Stage>

                <Stage
                    eyebrow="Stage 3"
                    title={selectedStrategy ? `Strategy Implementations – ${selectedStrategy.label}` : "Strategy Implementations"}
                    open={openStages[3]}
                    onToggle={() => toggleStage(3)}
                >
                    {!selectedStrategy && (
                        <p className="stage__paragraph">Pick a strategy in Stage 2 to see how you would carry it out.</p>
                    )}
                    {selectedStrategy && pathNodes.length > 0 && (
                        <p className="stage-path">Your path: {[selectedStrategy.optionKey, ...choice.path].join("  →  ")}</p>
                    )}
                    {stage3Rows.map((node, depth) => (
                        <SubStrategyRow
                            key={node.optionKey}
                            parent={node}
                            selectedKey={choice.path[depth]}
                            onSelect={(key) => update((c) => c.selectSubStrategy(depth, key))}
                        />
                    ))}
                    {selectedStrategy && !leafReached && stage3Rows.length > 0 && (
                        <p className="stage__paragraph">Pick a sub-strategy of {reached.optionKey} to continue.</p>
                    )}
                    {selectedStrategy && leafReached && pathNodes.length > 0 && (
                        <p className="stage__paragraph">
                            <strong>{reached.optionKey}</strong> is the last step on this branch. Continue to Stage 4.
                        </p>
                    )}
                    {selectedStrategy && (
                        <StageNotes
                            value={choice.implementationText}
                            onChange={(v) => update((c) => c.setImplementation(v))}
                            placeholder="Why did you take this path?"
                        />
                    )}
                </Stage>

                <Stage
                    eyebrow="Stage 4"
                    title={leafReached ? `Execute the Strategy – ${reached.label}` : "Execute the Strategy"}
                    open={openStages[4]}
                    onToggle={() => toggleStage(4)}
                >
                    {!leafReached && (
                        <p className="stage__paragraph">Reach the last step in Stage 3 to see the decisions.</p>
                    )}
                    {leafReached && decisionSteps.length === 0 && (
                        <p className="stage__paragraph">No decision steps have been added here yet.</p>
                    )}
                    <div className="decisions">
                        {decisionSteps.map((step) => (
                            <div key={step.stepId} style={{ display: "contents" }}>
                                <DecisionStep
                                    step={step}
                                    value={choice.getDecision(step.stepId) ?? ""}
                                    onChange={(v) => update((c) => c.setDecision(step.stepId, v))}
                                />
                                <DecisionArrow />
                            </div>
                        ))}
                    </div>
                    {leafReached && (
                        <StageNotes
                            value={choice.answerText}
                            onChange={(v) => update((c) => c.setAnswerText(v))}
                            placeholder="Record your reasoning for each decision…"
                        />
                    )}
                </Stage>
            </div>

            {showDetails && (
                <DetailsModal
                    defaultName={displayName}
                    defaultEmail={user?.email ?? ""}
                    onSkip={() => finish({})}
                    onSubmit={(candidate) => finish(candidate)}
                />
            )}
        </AppShell>
    );
}
