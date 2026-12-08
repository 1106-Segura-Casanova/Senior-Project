// Purpose: Public landing page for the site
import PublicLayout from "../components/public/PublicLayout";

const LOGO_ROWS = [3, 2];

export default function LandingPage() {
    return (
        <PublicLayout variant="landing">
            <div className="landing-content">
                <p className="landing-content__trusted">
                    Trusted by these companies to provide a premier training and evaluation service
                </p>

                <div className="logo-grid" aria-label="Partner companies">
                    {LOGO_ROWS.map((count, rowIndex) => (
                        <div className="logo-row" key={rowIndex}>
                            {Array.from({ length: count }, (_, i) => (
                                <div className="logo-tile" key={i}>
                                    Company Logo
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </PublicLayout>
    );
}
