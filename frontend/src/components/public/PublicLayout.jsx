// Purpose: shared default layout for the public facing pages (the landing page, signup and login pages)
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

import portrait from "../../assets/figma/jomini-portrait.png";

export default function PublicLayout({ variant = "default", children }) {
    return (
        <div className={`public-page${variant === "landing" ? " public-page--landing" : ""}`}>
            <SiteHeader />

            <main className="public-body">
                <div className="public-body__content">{children}</div>

                <div className="portrait" aria-hidden="true">
                    <img src={portrait} alt="" width="400" height="520" />
                </div>
            </main>

            <SiteFooter />
        </div>
    );
}
