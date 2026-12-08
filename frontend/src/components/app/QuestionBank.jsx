// Purpose: Question Bank with three category columns of Question Row
// In create mode rows are draggable (and clickable) and can be added to a new test.
import {useLibrary} from "../../context/LibraryContext";
import {CATEGORIES, topicLabel} from "../../lib/library";

// `question` is a models/Question
export function QuestionRow({number, question, interactive = false, added = false, onAdd}) {
    const className = [
        "question-row",
        interactive ? "question-row--interactive" : "",
        added ? "is-added" : ""
    ]
        .filter(Boolean)
        .join(" ");

    const content = (
        <>
            <span className="question-row__num">{number}</span>
            <span className="question-row__text">
                <span className="question-row__title">{question.getPrompt()}</span>
                <span className="question-row__topic">{topicLabel(question)}</span>
            </span>
        </>
    );

    if (!interactive){
        return <div className={className}>{content}</div>;
    }

    return(
        <button
            type="button"
            className={className}
            draggable
            onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", String(question.questionId));
                event.dataTransfer.effectAllowed = "copy";
                event.currentTarget.classList.add("is-dragging");
            }}
            onDragEnd={(event) => event.currentTarget.classList.remove("is-dragging")}
            onClick={() => onAdd?.(question.questionId)}
            aria-pressed={added}
            title={added ? "Already added" : "Click or drag to add"}
        >
            {content}
        </button>
    );
}

export default function QuestionBank({interactive = false, addedIds = [], onAdd}) {
    const {questionsByCategory, loading, error} = useLibrary();

    if (loading){
        return <p className="panel-status">Loading question bank…</p>;
    }

    if (error){
        return(
            <p className="panel-status" role="alert">
                {error}
            </p>
        );
    }

    return(
        <div className="question-bank">
            {CATEGORIES.map((category) => (
                <section className="bank-column" key={category.id} aria-label={category.name}>
                    <h2 className="bank-label">{category.name}</h2>
                    {questionsByCategory(category.id).map((question) => (
                        <QuestionRow
                            key={question.questionId}
                            number={question.questionId}
                            question={question}
                            interactive={interactive}
                            added={addedIds.includes(question.questionId)}
                            onAdd={onAdd}
                        />
                    ))}
                </section>
            ))}
        </div>
    );
}
