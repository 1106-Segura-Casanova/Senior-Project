// Purpose: define fixtures for the fontend unit tests (kinda like conftest.py from the backend)

import {Question} from "../models/Question";
import { QuestionType } from "../models/QuestionType";
import {Test} from "../models/Test"
import {TestRun} from "../models/TestRun"

const QUESTION_TYPE = {
    questionTypeId: 1,
    typeName: "case-study",
    inputFormat: {stages: [{number: 1}, {number: 2}, {number: 3}, {number: 4}]},
    validationRules: {strategy_required: false, max_notes_length: 5000}
}

const SCORING = {
    explanation: "A smaller transfer covers Reno’s immediate gap while an expedited supplier order refills the network."
}

const CASE_STUDY = {
    title: "The Reno–Sacramento Stockout",
    kind: "Case study",
    brief: "A bottled beverage distributor runs two distribution centers.",
    artifacts_note: "inventory snapshot, demand forecast."
};

const STEPS = {
    A: [
        ["How much to transfer?", ["24 pallets (1 truck)", 1], ["48 pallets (2 trucks)", 0]],
        ["How urgent?", ["Earliest available departure", 1], ["Next scheduled run", 0]],
        ["Re-check Sacramento", ["Hold back 20 pallets as buffer", 1], ["Escalate to planning", 0]]
    ],
    B: [
        ["How fast should the supplier ship?", ["Overnight", 1], ["Two-day", 0]],
        ["Who pays the expedite fee?", ["Split with supplier", 1], ["We pay all of it", 0]],
        ["What happens to Reno meanwhile?", ["Ration to top customers", 1], ["Do nothing", 0]]
    ],
    C: [
        ["How much to transfer now?", ["24 pallets (1 truck)", 1], ["48 pallets (2 trucks)", 0]],
        ["How much to expedite?", ["Cover the remaining gap", 1], ["Double the usual order", 0]],
        ["How do you rebalance later?", ["Send stock back to Sacramento", 1], ["Leave it in Reno", 0]]
    ]
};

function steps(strategyId, optionKey){
    return STEPS[optionKey].map(([question, ...options], i) => {
        const stepId = strategyId * 10 + i + 1;
        return {
            stepId,
            strategyId,
            stepNumber: i + 1,
            code: `${optionKey}${i + 1}`,
            question,
            options: options.map(([label, points], j) => ({ optionId: stepId * 10 + j, stepId, label, points }))
        };
    });
}

const STRATEGIES = [
    ["A", "Transfer", "Move stock from Sacramento to Reno", 2],
    ["B", "Expedite", "Pay supplier to ship faster", 1],
    ["C", "Combine", "Transfer plus expedite together", 4]
];

function subStrategies(questionId, parentId){
    const c1 = questionId * 1000 + 1;
    const c2 = questionId * 1000 + 2;
    const c21 = questionId * 1000 + 3;
    return [
        {
            strategyId: c1, questionId, parentId, optionKey: "C1", name: "Transfer first",
            description: "", expectedTradeoffs: "", points: 3, children: [],
            steps: steps(parentId, "C").map((step) => ({ ...step, strategyId: c1 }))
        },
        {
            strategyId: c2, questionId, parentId, optionKey: "C2", name: "Expedite first",
            description: "", expectedTradeoffs: "", points: 1, steps: [],
            children: [
                {
                    strategyId: c21, questionId, parentId: c2, optionKey: "C2.1", name: "Split the order",
                    description: "", expectedTradeoffs: "", points: 1, children: [],
                    steps: [{
                        stepId: c21 * 10 + 1, strategyId: c21, stepNumber: 1, code: "D1", question: "Which supplier ships first?",
                        options: [
                            { optionId: (c21 * 10 + 1) * 10, stepId: c21 * 10 + 1, label: "The closer one", points: 1 },
                            { optionId: (c21 * 10 + 1) * 10 + 1, stepId: c21 * 10 + 1, label: "The cheaper one", points: 0 }
                        ]
                    }]
                }
            ]
        }
    ];
}

function question(questionId, category, prompt, topic, difficulty){
    return {
        questionId,
        prompt,
        category,
        topic,
        difficulty,
        context: { category, topic, difficulty, ...CASE_STUDY },
        questionTypeId: 1,
        scoringCriteria: SCORING,
        questionType: QUESTION_TYPE,
        strategies: STRATEGIES.map(([optionKey, name, description, points], i) => {
            const strategyId = questionId * 10 + i;
            const branches = optionKey === "C";
            return {
                strategyId,
                questionId,
                parentId: null,
                optionKey,
                name,
                description,
                expectedTradeoffs: `${name} trade-offs`,
                points,
                children: branches ? subStrategies(questionId, strategyId) : [],
                steps: branches ? [] : steps(strategyId, optionKey)
            };
        }),
        artifacts: [
            {
                artifactId: questionId * 10,
                questionId,
                type: "snapshot",
                fileLocation: null,
                metadata: { name: "Reno DC", lines: ["On hand: 180 pallets"], status: { tone: "risk", text: "Stockout risk" } }
            }
        ]
    };
}

export const QUESTIONS_JSON = [
    question(1, "inventory", "Safety Stock Levels", "Inventory", "Easy"),
    question(2, "inventory", "EOQ Calculation", "Inventory", "Medium"),
    question(4, "inventory", "The Bullwhip Effect", "Supply Chain", "Medium"),
    question(10, "warehousing", "Cross-Docking Basics", "Warehousing", "Easy"),
    question(11, "warehousing", "Slotting Optimization", "Warehousing", "Hard"),
    question(12, "warehousing", "FIFO vs. FEFO Picking", "Warehousing", "Easy"),
    question(13, "warehousing", "Pick Path Routing", "Warehousing", "Medium"),
    question(14, "warehousing", "Dock Door Scheduling", "Warehousing", "Medium"),
    question(15, "warehousing", "Truckload vs. LTL", "Transportation", "Easy"),
    question(16, "warehousing", "Freight Cost per Mile", "Transportation", "Medium"),
    question(17, "warehousing", "Last-Mile Delivery", "Transportation", "Medium"),
    question(18, "warehousing", "Incoterms Basics", "Transportation", "Easy"),
    question(22, "industrial", "Little's Law", "Queuing", "Medium")
];

export const TESTS_JSON = [
    {
        testId: "warehouse-supervisor",
        title: "Warehouse Supervisor",
        description: "",
        createdBy: null,
        author: "Jomini Library",
        questionIds: [10, 11, 12, 13, 14, 15, 16, 17, 18]
    },
    { testId: "logistics-manager", title: "Logistics Manager", description: "", createdBy: null, author: "Jomini Library", questionIds: [1, 2, 4] }
];

export const RUNS_JSON = {
    "warehouse-supervisor": [
        {
            runId: 9,
            testId: "warehouse-supervisor",
            candidateName: "Kevin Tran",
            startTime: "2026-10-27T16:11:48Z",
            endTime: "2026-10-27T17:00:00Z",
            durationSeconds: 2892,
            score: 67,
            maxScore: 90,
            status: "completed"
        },
        {
            runId: 8,
            testId: "warehouse-supervisor",
            candidateName: "Kevin Fregoso",
            startTime: "2026-10-25T16:07:20Z",
            endTime: "2026-10-25T17:00:00Z",
            durationSeconds: 3160,
            score: 72,
            maxScore: 90,
            status: "completed"
        }
    ],
    "logistics-manager": []
};

const WAREHOUSE_SCORES = [6, 7, 9, 7, 8, 9, 6, 7, 8];

export const REPORT_9_JSON = {
    runId: 9,
    testId: "warehouse-supervisor",
    testTitle: "Warehouse Supervisor",
    candidate: { name: "Kevin Tran", email: null, phone: null },
    startTime: "2026-10-27T16:11:48Z",
    endTime: "2026-10-27T17:00:00Z",
    durationSeconds: 2892,
    status: "completed",
    score: 67,
    maxScore: 90,
    pct: 74,
    level: "Proficient",
    grader: "Jomini Library",
    categories: [
        { name: "Warehousing", score: 37, max: 50, questions: 5, pct: 74 },
        { name: "Transportation", score: 30, max: 40, questions: 4, pct: 75 }
    ],
    questionScores: TESTS_JSON[0].questionIds.map((qid, i) => ({
        question: QUESTIONS_JSON.find((q) => q.questionId === qid),
        score: WAREHOUSE_SCORES[i],
        max: 10
    })),
    choices: [
        {
            choiceId: 1,
            questionId: 10,
            strategyId: 100,
            selectedOption: "A",
            observationsText: "Reno has ~2 days of cover.",
            justificationText: "Chose Transfer.",
            answerText: "Sent 2 trucks.",
            decisions: [
                { stepId: 1001, optionId: 10011 },
                { stepId: 1002, optionId: 10020 },
                { stepId: 1003, optionId: 10031 }
            ]
        }
    ]
};

export const QUESTIONS = QUESTIONS_JSON.map(Question.fromApi);
export const TESTS = TESTS_JSON.map(Test.fromApi);
export const RUNS = Object.fromEntries(
    Object.entries(RUNS_JSON).map(([testId, rows]) => [testId, rows.map(TestRun.fromSummary)])
);
export const REPORT_9 = TestRun.fromReport(REPORT_9_JSON);
