// Purpose: the three sidebar variants from Figma
//   LibrarySidebar: Create Assessment + My Assessments list
//   CreateSidebar: name textfield, Done, and the drop box for dragged questions (needs cancel button)
//   AssessmentSidebar: test title and the question list while taking/reviewing
import {Link, NavLink} from "react-router-dom";

import {useLibrary} from "../../context/LibraryContext";
import {topicLabel} from "../../lib/library";
import {libraryPage} from "../../models/pages";

import libraryPlus from "../../assets/figma/library-plus.svg";
import sidebarLine from "../../assets/figma/sidebar-line.svg";
import dragHandle from "../../assets/figma/drag-handle.svg";

function HomeIcon(){
    return(
        <svg className="sidebar-home__icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
            <path
                d="M3 11.5 12 4l9 7.5M5.5 10v9.5h4.5V14h4v5.5h4.5V10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function LibrarySidebar({tests}){
    return(
        <nav className="sidebar-library" aria-label="Library">
            <Link className="sidebar-home" to={libraryPage.route}>
                <HomeIcon />
                <span>Jomini Library</span>
            </Link>

            <Link className="sidebar-create" to="/library/create">
                <img src={libraryPlus} alt="" width="32" height="32" />
                <span>Create Assessment</span>
            </Link>

            <img className="sidebar-rule" src={sidebarLine} alt="" />

            <div className="sidebar-section">My Assessments</div>

            <ul className="sidebar-list">
                {tests.map((test) => (
                    <li key={test.testId}>
                        <NavLink
                            to={`/assessments/${test.testId}`}
                            className={({ isActive }) => (isActive ? "is-active" : undefined)}
                        >
                            {test.title}
                        </NavLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

// 'draft' is the test being built
export function CreateSidebar({
    draft,
    onTitleChange,
    onRemove,
    onDrop,
    isOver,
    onDragOver,
    onDragLeave,
    onDone,
    error = "",
    busy = false
}) {
    const { getQuestion } = useLibrary();
    const canFinish = draft.title.trim().length > 0 && draft.questionCount > 0 && !busy;

    return(
        <div className="sidebar-create-mode">
            <form
                className="title-row"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (canFinish) onDone();
                }}
            >
                <input
                    className="title-input"
                    type="text"
                    placeholder="Name your assessment"
                    aria-label="Assessment name"
                    value={draft.title}
                    onChange={(event) => onTitleChange(event.target.value)}
                    autoFocus
                />
                <button type="submit" className="done-button" disabled={!canFinish}>
                    {busy ? "Saving…" : "Done"}
                </button>
            </form>

            {error && (
                <p className="sidebar-error" role="alert">
                    {error}
                </p>
            )}

            <section
                className={'drop-box${isOver ? " is-over" : ""}'}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                aria-label="Questions in this assessment"
            >
                <header className="drop-box__header">
                    <span>Questions</span>
                    <span className="drop-box__count">{draft.questionCount} added</span>
                </header>

                {draft.getQuestions(getQuestion).map((question) => (
                    <div className="added-question" key={question.questionId}>
                        <img className="added-question__handle" src={dragHandle} alt="" width="10" height="16" />
                        <span className="added-question__num">{question.questionId}</span>
                        <span className="added-question__text">
                            <span className="added-question__title">{question.getPrompt()}</span>
                            <span className="added-question__topic">{topicLabel(question)}</span>
                        </span>
                        <button
                            type="button"
                            className="added-question__remove"
                            aria-label={'Remove ${question.getPrompt()}'}
                            onClick={() => onRemove(question.questionId)}
                        >
                            ×
                        </button>
                    </div>
                ))}

                <div className="drop-zone">Drag questions here</div>
            </section>
        </div>
    );
}

export function AssessmentSidebar({test, questions, currentIndex, linkFor}){
    return(
        <div className="sidebar-assessment">
            <Link className="assessment-title" to={'/assessments/${test.testId}'}>
                <span className="assessment-title__name">{test.title}</span>
                <span className="assessment-title__sub">
                    Question {currentIndex} of {questions.length}
                </span>
            </Link>

            <nav className="question-list" aria-label="Questions">
                <header className="drop-box__header">
                    <span>Questions</span>
                    <span className="drop-box__count">{questions.length} questions</span>
                </header>

                {questions.map((question, i) => {
                    const index = i + 1;
                    const active = index === currentIndex;

                    return (
                        <Link
                            key={question.questionId}
                            to={linkFor(index)}
                            className={'question-item${active ? " is-active" : ""}'}
                            aria-current={active ? "page" : undefined}
                        >
                            <span className="question-item__num">{index}</span>
                            <span className="question-item__text">
                                <span className="question-item__title">{question.getPrompt()}</span>
                                <span className="question-item__topic">{topicLabel(question)}</span>
                            </span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
