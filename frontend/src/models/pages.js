// Purpose: the app's pages, which are instances of a Page class. Pages have a route, a title, and a React component to render.
import { Page } from "./Page";
import { apiClient, authSession, localStore, sessionStore } from "./Resource";

import LandingPage from "../pages/LandingPage";
import SignUpPage from "../pages/SignUpPage";
import LogInPage from "../pages/LogInPage";
import LibraryPage from "../pages/LibraryPage";
import CreateAssessmentPage from "../pages/CreateAssessmentPage";
import AssessmentPage from "../pages/AssessmentPage";
import QuestionPage from "../pages/QuestionPage";
import ScoreReportPage from "../pages/ScoreReportPage";
import ReviewQuestionPage from "../pages/ReviewQuestionPage";

export const landingPage = new Page({ pageId: "landing", title: "The Jomini Library", route: "/", components: [LandingPage] });

export const signUpPage = new Page({
    pageId: "sign-up",
    title: "Sign up",
    route: "/signup",
    components: [SignUpPage],
    resources: [apiClient]
});

export const logInPage = new Page({
    pageId: "log-in",
    title: "Log in",
    route: "/login",
    components: [LogInPage],
    resources: [apiClient]
});

export const libraryPage = new Page({
    pageId: "library",
    title: "Jomini Library",
    route: "/library",
    components: [LibraryPage],
    resources: [authSession, apiClient]
});

export const createAssessmentPage = new Page({
    pageId: "create-assessment",
    title: "Creating Assessment",
    route: "/library/create",
    components: [CreateAssessmentPage],
    resources: [authSession, apiClient, localStore]
});

export const assessmentPage = new Page({
    pageId: "assessment",
    title: "Selected Assessment",
    route: "/assessments/:assessmentId",
    components: [AssessmentPage],
    resources: [authSession, apiClient]
});

export const questionPage = new Page({
    pageId: "question",
    title: "Question",
    route: "/assessments/:assessmentId/run/:questionIndex",
    components: [QuestionPage],
    resources: [authSession, apiClient, sessionStore]
});

export const scoreReportPage = new Page({
    pageId: "score-report",
    title: "Score Report",
    route: "/assessments/:assessmentId/results/:runId",
    components: [ScoreReportPage],
    resources: [authSession, apiClient]
});

export const reviewQuestionPage = new Page({
    pageId: "review-question",
    title: "Review Question",
    route: "/assessments/:assessmentId/results/:runId/review/:questionIndex",
    components: [ReviewQuestionPage],
    resources: [authSession, apiClient]
});

export const PAGES = [
    landingPage,
    signUpPage,
    logInPage,
    libraryPage,
    createAssessmentPage,
    assessmentPage,
    questionPage,
    scoreReportPage,
    reviewQuestionPage
];
