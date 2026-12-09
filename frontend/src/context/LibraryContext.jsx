// Purpose: kinda like AuthContext.jsx but it allows components to get the contents of the library (questions and tests/assessments)

import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState,
    useCallback
} from "react";

import {
    useAuth
} from "./AuthContext"

import {
    getQuestions,
    getTests,
    createTest
} from "../services/api"

import {
    Test
} from "../models/Test"

const LibraryContext = createContext(null);
const EMPTY = {
    questions: [],
    tests: [],
    loadedFor: null,
    error: ""
}

export function LibraryProvider({ children }){
    const { user, getToken } = useAuth();
    const [state, setState] = useState(EMPTY);
    const [version, setVersion] = useState(0);
    const refresh = useCallback(() => setVersion((v) => v + 1), []);
    useEffect(() => {
        if (!user) return undefined;
        let cancelled = false;
        (async () => {
            try {
                const token = await getToken();
                const [questions, tests] = await Promise.all([getQuestions(token), getTests(token)]);
                if (!cancelled) setState({ questions, tests, loadedFor: user.uid, error: "" });
            }
            catch (err) {
                if (!cancelled) setState({ questions: [], tests: [], loadedFor: user.uid, error: err.message });
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [user, getToken, version]);
    const value = useMemo(() => {
        const current = user && state.loadedFor === user.uid ? state : EMPTY;
        const { questions, tests, error } = current;
        const loading = Boolean(user) && state.loadedFor !== user.uid;
        return {
            questions,
            tests,
            loading,
            error,
            refresh,
            getQuestion(id){
                return questions.find((q) => q.questionId === Number(id)) ?? null;
            },
            questionsByCategory(categoryId){
                return questions.filter((q) => q.category === categoryId);
            },
            getTest(id){
                return tests.find((t) => t.testId === id) ?? null;
            },
            async addTest(test) {
                const token = await getToken();
                const created = await createTest(test instanceof Test ? test : new Test(test), token);
                setState((cur) => ({ ...cur, tests: [...cur.tests, created] }));
                return created;
            }
        };
    }, [state, user, getToken, refresh]);
    return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(){
    const ctx = useContext(LibraryContext);
    if(!ctx){
        throw new Error("useLibrary must be used inside <LibraryProvider>")
    }
    return ctx;
}