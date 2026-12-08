// Purpose: Run Row and Score Row

import {Link} from "react-router-dom";
import {formatDuration, formatRunDate, topicLabel} from "../../lib/library";

// 'run' is a models/TestRun summary. 'number' is the index in the list
export function RunRow({run, number, to}){
    return(
        <Link className="run-row" to={to}>
            <span className="run-row__num">{number}</span>
            <span className="run-row__text">
                <span className="run-row__name">{run.candidateName || "Anonymous candidate"}</span>
                <span className="run-row__date">{formatRunDate(run.endTime)}</span>
            </span>
            <span className="run-row__score">
                {run.score}/{run.maxScore}
            </span>
            <span className="run-row__duration">{formatDuration(run.durationSeconds)}</span>
        </Link>
    );
}

export function ScoreRow({index, question, score, max, to}){
    return(
        <Link className="score-row" to={to}>
            <span className="score-row__num">{index}</span>
            <span className="score-row__text">
                <span className="score-row__title">{question.getPrompt()}</span>
                <span className="score-row__topic">{topicLabel(question)}</span>
            </span>
            <span className="score-row__score">
                {score}/{max}
            </span>
        </Link>
    );
}
