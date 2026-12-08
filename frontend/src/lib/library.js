// Purpose: helpers for library data.
// category labels, topic, difficulty, time estimates, and run formatting.

export const CATEGORIES = [
    {id: "inventory", name: "Inventory & Supply Chain"},
    {id: "warehousing", name: "Warehousing & Transportation"},
    {id: "industrial", name: "Industrial Engineering"}
];

export function categoryName(categoryId){
    return CATEGORIES.find((c) => c.id === categoryId)?.name ?? categoryId;
}

export function topicLabel(question){
    return `${question.topic} · ${question.difficulty}`;
}

// ~6 minutes per question, matching "9 questions, est. 0 hr 54 min".
export function estimateLabel(questionCount){
    const minutes = Math.round(questionCount * 6);
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `${questionCount} question${questionCount === 1 ? "" : "s"}, est. ${hours} hr ${rest} min`;
}

// "2026-10-27T17:00:00Z" -> "Oct 27, 2026"
export function formatRunDate(isoString){
    if (!isoString) return "";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
}

// 2892 -> "48:12", 3858 -> "1:04:18"
export function formatDuration(totalSeconds){
    if (totalSeconds == null || Number.isNaN(Number(totalSeconds))) return "—";
    const seconds = Math.max(0, Math.floor(Number(totalSeconds)));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = seconds % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`;
}
