// Purpose: assessment components: the collapsible Stage card,
// DC Snapshot and Artifact content, Stage Notes, Strategy Option,
// Substrategy row (Stage 3), Decision Step (Stage 4) and the review's stage score line.
import chevronUp from "../../assets/figma/chevron-up-stage.svg";
import chevronDown from "../../assets/figma/chevron-down-stage.svg";
import arrowDown from "../../assets/figma/arrow-down.svg";

export function Stage({eyebrow, title, open, onToggle, collapsible = true, children}){
    const headerContent = (
        <>
            <span className="stage__titles">
                <span className="stage__eyebrow">{eyebrow}</span>
                <span className="stage__title">{title}</span>
            </span>
            {collapsible && (
                <img className="stage__chevron" src={open ? chevronUp : chevronDown} alt="" width="24" height="24" />
            )}
        </>
    );

    return(
        <section className="stage">
            {collapsible ? (
                <button type="button" className="stage__header" aria-expanded={open} onClick={onToggle}>
                    {headerContent}
                </button>
            ) : (
                <div className="stage__header stage__header--static">{headerContent}</div>
            )}

            {(open || !collapsible) && <div className="stage__body">{children}</div>}
        </section>
    );
}

export function DCSnapshot({snapshot}){
    return(
        <div className="snapshot">
            <p className="snapshot__name">{snapshot.name}</p>
            {snapshot.lines.map((line) => (
                <p className="snapshot__line" key={line}>
                    {line}
                </p>
            ))}
            <p className={`snapshot__status snapshot__status--${snapshot.status.tone}`}>{snapshot.status.text}</p>
        </div>
    );
}

export function StageNotes({label = "Notes", value, onChange, placeholder, readOnly = false}){
    return(
        <div className="stage-notes">
            <label className="stage-notes__label">
                {label}
                <textarea
                    className="stage-notes__field"
                    value={value}
                    onChange={onChange ? (event) => onChange(event.target.value) : undefined}
                    placeholder={placeholder}
                    readOnly={readOnly}
                    style={{marginTop: 8, fontWeight: 400}}
                />
            </label>
        </div>
    );
}

export function StrategyOption({strategy, selected, optimal, label, disabled, onSelect}){
    const className = ["strategy", selected ? "is-selected" : "", optimal ? "is-optimal" : ""]
        .filter(Boolean)
        .join(" ");

    return(
        <button
            type="button"
            className={className}
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => onSelect?.(strategy.optionKey)}
        >
            <span className="strategy__name">
                {strategy.optionKey}. {strategy.name}
                {label ? ` · ${label}` : ""}
            </span>
            <span className="strategy__desc">{strategy.getDescription()}</span>
        </button>
    );
}

// 'step' is an entry of Strategy.steps; 'value' is the optionId (or "" / null)
export function DecisionStep({step, value, onChange, readOnly = false}){
    const chosen = step.options.find((o) => o.optionId === Number(value));
    return(
        <div className="decision">
            <span className="decision__code">{step.code}</span>
            <span className="decision__question">{step.question}</span>
            {readOnly ? (
                <span className="decision__chosen">Chose: {chosen?.label ?? "—"}</span>
            ) : (
                <select
                    className="decision__select"
                    aria-label={step.question}
                    value={value ?? ""}
                    onChange={(event) => onChange(event.target.value)}
                >
                    <option value="">Choose…</option>
                    {step.options.map((option) => (
                        <option key={option.optionId} value={option.optionId}>
                            {option.label}
                        </option>
                    ))}
                </select>
            )}
        </div>
    );
}

export function DecisionArrow(){
    return <img className="decision__arrow" src={arrowDown} alt="" width="16" height="16" />;
}

// Stage 1 artifact: its image once the file exists, a placeholder image until then
export function ArtifactTile({artifact}){
    const content = artifact.getContent();
    return(
        <figure className="artifact">
            {content.fileLocation ? (
                <img className="artifact__image" src={content.fileLocation} alt={content.name ?? ""} />
            ) : (
                <div className="artifact__image artifact__image--placeholder">
                    <span>Placeholder image</span>
                </div>
            )}
            <figcaption className="artifact__name">{content.name}</figcaption>
        </figure>
    );
}

// Stage 3: one row of sub-strategy buttons (the children of the node picked above it)
export function SubStrategyRow({parent, selectedKey, onSelect, readOnly = false, showPoints = false}){
    return(
        <div className="sub-strategies">
            <p className="sub-strategies__label">Sub-strategies of {parent.optionKey}</p>
            <div className="sub-strategies__buttons">
                {parent.getChildren().map((child) => {
                    const selected = child.optionKey === selectedKey;
                    const detail = showPoints
                        ? `${child.points} of ${Math.max(...parent.getChildren().map((c) => c.points))} pts`
                        : child.isLeaf
                          ? child.getDescription() || "Last step"
                          : child.getDescription() || `Branches into ${child.children.length} more`;
                    return (
                        <button
                            key={child.optionKey}
                            type="button"
                            className={'sub-strategy${selected ? " is-selected" : ""}'}
                            aria-pressed={selected}
                            disabled={readOnly}
                            onClick={() => onSelect?.(child.optionKey)}
                        >
                            <span className="sub-strategy__code">{child.optionKey}</span>
                            <span className="sub-strategy__name">{child.name}</span>
                            <span className="sub-strategy__desc">{detail}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// Review: "Stage 3 score: 75% → C · 3 pts"
export function StageScore({result}){
    if (!result) return null;
    const text = result.grade
        ? `${Math.round(result.score * 100)}%  →  ${result.grade}  ·  ${result.points} pts`
        : `Not answered  ·  ${result.points} pts`;
    return(
        <p className="stage-score">
            Stage {result.stage} score: {text}
        </p>
    );
}
