// Purpose: library page frame: sidebar on the left, header strip with
// user pill, and the tinted panel that holds page content.
// theme=dark for the library and theme=light for the assessment.
import UserMenu from "./UserMenu";

export default function AppShell({ theme = "light", sidebar, hero, children }){
    return(
        <div className={`shell theme-${theme}`}>
            <aside className="sidebar">{sidebar}</aside>

            <div className="shell-main">
                <header className="shell-header">
                    <UserMenu />
                </header>

                {hero}

                <main className="shell-panel">{children}</main>
            </div>
        </div>
    );
}
