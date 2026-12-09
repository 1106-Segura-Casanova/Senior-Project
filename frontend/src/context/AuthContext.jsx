// Purpose: make auth info available to any component that needs it
import {
    createContext,
    useCallBack,
    useContext,
    useEffect,
    useMemo,
    useState,
    useCallback
} from "react";

import {
    registerUser,
    loginUser,
    logoutUser,
    subscribeToAuthChanges,
    getUserToken,
    updateDisplayName
} from "../services/auth";

import {
    getCurrentProfile
} from "../services/api"

export const AuthContext = createContext(null);

export function AuthProvider({ children }){
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [profile, setProfile] = useState(null);
    const [profileError, setProfileError] = useState("");
    useEffect(() => {
        const unsubscribe = subscribeToAuthChanges((currentUser) => {
            setUser(currentUser);
            setAuthLoading(false);
        });
        return () => unsubscribe();
    }, []);
    useEffect(() => {
        if (!user) return undefined;
        let cancelled = false;
        async function loadProfile(){
            try {
                const token = await getUserToken(user);
                const data = await getCurrentProfile(token);
                if (!cancelled){
                    setProfile({ uid: user.uid, data });
                    setProfileError("");
                }
            }
            catch (err){
                if (!cancelled) setProfileError(err.message);
            }
        }
        loadProfile();
        return () => {
            cancelled = true;
        }
    }, [user]);
    const getToken = useCallback(() => getUserToken(user), [user]);

    const value = useMemo(() => {
        const currentProfile = user && profile?.uid === user.uid ? profile.data : null;
        const displayName =
            currentProfile?.display_name ||
            user?.displayName ||
            (user?.email ? user.email.split("@")[0] : "");
        return{
            user,
            profile: currentProfile,
            profileError: user ? profileError : "",
            authLoading,
            displayName,
            getToken,
            async register(fullName, email, password){
                const newUser = await registerUser(email, password);
                await updateDisplayName(newUser, fullName);
                return newUser;
            },
            login(email, password){
                return loginUser(email, password);
            },
            logout(){
                return logoutUser();
            }
        };
    }, [user, profile, profileError, authLoading, getToken]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(){
    const ctx = useContext(AuthContext);
    if(!ctx){
        throw new Error("useAuth must be used inside <AuthProvider>")
    }
    return ctx;
}