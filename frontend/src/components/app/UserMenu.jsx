// Purpose: Figma header for the signed-in user, displays the avatar, name and logtout menu. 
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import avatar from "../../assets/figma/avatar.png";
import chevron from "../../assets/figma/chevron-down.svg";

export default function UserMenu() {
    const { user, displayName, logout } = useAuth();
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!open) return undefined;

        function onPointerDown(event) {
            if (rootRef.current && !rootRef.current.contains(event.target)) {
                setOpen(false);
            }
        }

        function onKeyDown(event) {
            if (event.key === "Escape") setOpen(false);
        }

        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);

        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    async function handleLogout() {
        setOpen(false);
        await logout();
        navigate("/", { replace: true });
    }

    return (
        <div className="user-menu" ref={rootRef}>
            <button
                type="button"
                className="user-pill"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
            >
                <span className="user-pill__avatar">
                    <img src={avatar} alt="" />
                </span>
                <span>{displayName || "Account"}</span>
                <img className="user-pill__chevron" src={chevron} alt="" width="16" height="16" />
            </button>

            {open && (
                <div className="user-menu__dropdown" role="menu">
                    {user?.email && <div className="user-menu__email">{user.email}</div>}
                    <button type="button" className="user-menu__item" role="menuitem" onClick={handleLogout}>
                        Log out
                    </button>
                </div>
            )}
        </div>
    );
}
