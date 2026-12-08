// Purpose: Public page creating a firebase account with email and password for the site 
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import PublicLayout from "../components/public/PublicLayout";
import AuthCard from "../components/public/AuthCard";
import InputField from "../components/ui/InputField";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { friendlyAuthError } from "../services/auth";

export default function SignUpPage() {
    const { user, authLoading, register } = useAuth();
    const navigate = useNavigate();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (!authLoading && user) {
        return <Navigate to="/library" replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (password.length < 8) {
            setError("Use a password with at least 8 characters.");
            return;
        }

        setSubmitting(true);

        try {
            await register(fullName.trim(), email.trim(), password);
            navigate("/library", { replace: true });
        } catch (err) {
            setError(friendlyAuthError(err));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <PublicLayout>
            <AuthCard
                title="Create your account"
                subtitle="Practice on curated supply chain and logistics problems, and track every run."
            >
                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <InputField
                        label="Full name"
                        type="text"
                        name="fullName"
                        placeholder="e.g. Antoine-Henri Jomini"
                        autoComplete="name"
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        required
                    />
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
                        placeholder="At least 8 characters"
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                    />

                    {error && (
                        <p className="error-text" role="alert">
                            {error}
                        </p>
                    )}

                    <Button variant="gold" block type="submit" disabled={submitting}>
                        {submitting ? "Creating account…" : "Create account"}
                    </Button>
                </form>

                <p className="auth-switch">
                    Already have an account? <Link to="/login">Log in</Link>
                </p>
            </AuthCard>
        </PublicLayout>
    );
}
