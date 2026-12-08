// Purpose: Public page letting users login with email and password 
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import PublicLayout from "../components/public/PublicLayout";
import AuthCard from "../components/public/AuthCard";
import InputField from "../components/ui/InputField";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { friendlyAuthError } from "../services/auth";

export default function LogInPage() {
    const { user, authLoading, login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from || "/library";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (!authLoading && user) {
        return <Navigate to={redirectTo} replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            await login(email.trim(), password);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(friendlyAuthError(err));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <PublicLayout>
            <AuthCard title="Welcome back" subtitle="Log in to continue your assessments and review your results.">
                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <InputField
                        label="Email"
                        type="email"
                        name="email"
                        placeholder="name@company.com"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />
                    <InputField
                        label="Password"
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                    />

                    <div className="auth-forgot">
                        <a href="#forgot" onClick={(event) => event.preventDefault()} title="Password reset is coming soon">
                            Forgot password?
                        </a>
                    </div>

                    {error && (
                        <p className="error-text" role="alert">
                            {error}
                        </p>
                    )}

                    <Button variant="gold" block type="submit" disabled={submitting}>
                        {submitting ? "Logging in…" : "Log in"}
                    </Button>
                </form>

                <p className="auth-switch">
                    New to The Jomini Library? <Link to="/signup">Sign up</Link>
                </p>
            </AuthCard>
        </PublicLayout>
    );
}
