// Purpose: define what the library page looks like (the page that shows up after ya log in)

import AppShell from "../components/app/AppShell"
import {LibrarySidebar} from "../components/app/Sidebar"
import QuestionBank from "../components/app/QuestionBank"
import {useLibrary} from "../context/LibraryContext"
import heroImage from "../assets/figma/library-hero.png"

export function LibraryHero() {
    return (
        <div className="library-hero">
            <img className="library-hero__img" src={heroImage} alt="" width="297" height="297" />
            <h1 className="library-hero__title">Jomini Library</h1>
        </div>
    );
}

export default function LibraryPage() {
    const {tests} = useLibrary();
    return (
        <AppShell theme="dark" sidebar={<LibrarySidebar tests={tests} />} hero={<LibraryHero />}>
            <QuestionBank />
        </AppShell>
    );
}