// Purpose: Figma "Site Header" for the public pages (singup, login, landing page)
import { Link } from "react-router-dom";

import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";

export default function SiteHeader() {
    const { user, logout } = useAuth();

    return (
        <header className="site-header">
            <Link className="site-header__brand" to="/">
                The Jomini Library
            </Link>

            <nav className="site-header__actions" aria-label="Account">
                {user ? (
                    <>
                        <Button variant="gold" to="/library">
                            Open library
                        </Button>
                        <Button variant="outlineGold" onClick={() => logout()}>
                            Log out
                        </Button>
                    </>
                ) : (
                    <>
                        <Button variant="gold" to="/signup">
                            Sign up
                        </Button>
                        <Button variant="outlineGold" to="/login">
                            Log in
                        </Button>
                    </>
                )}
            </nav>
        </header>
    );
}
