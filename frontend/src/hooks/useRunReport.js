// Purpose: fetches run's score report (GET /api/runs/{id}) 
// the Score Report and Review pages use it.
import {useEffect, useState} from "react";
import {useAuth} from "../context/AuthContext";
import {getTestRun} from "../services/api";

export function useRunReport(runId){
    const {getToken} = useAuth();
    const [state, setState] = useState({forRunId: null, run: null, error: ""});

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try{
                const token = await getToken();
                const run = await getTestRun(runId, token);
                if (!cancelled) setState({forRunId: runId, run, error: ""});
            }catch (err){
                if (!cancelled) setState({forRunId: runId, run: null, error: err.message});
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [runId, getToken]);

    const loading = state.forRunId !== runId;

    return{
        run: loading ? null : state.run,
        loading,
        error: loading ? "" : state.error
    };
}
