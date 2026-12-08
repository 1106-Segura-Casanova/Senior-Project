// Purpose: the signup and login card with the site styling
import { NavLink } from "react-router-dom";

export default function AuthCard({ title, subtitle, children }) {
    return (
        <section className="auth-card" aria-labelledby="auth-title">
            <nav className="auth-tabs" aria-label="Sign up or log in">
                <NavLink
                    to="/signup"
                    className={({ isActive }) => `auth-tab${isActive ? " auth-tab--active" : ""}`}
                >
                    Sign up
                </NavLink>
                <NavLink
                    to="/login"
                    className={({ isActive }) => `auth-tab${isActive ? " auth-tab--active" : ""}`}
                >
                    Log in
                </NavLink>
            </nav>

            <div className="auth-heading">
                <h1 className="auth-heading__title" id="auth-title">
                    {title}
                </h1>
                <p className="auth-heading__sub">{subtitle}</p>
            </div>

            {children}
        </section>
    );
}
