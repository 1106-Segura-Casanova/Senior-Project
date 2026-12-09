
import {Navigate, Route, Routes} from "react-router-dom"
import ProtectedRoute from "./components/app/ProtectedRoute"
import {PAGES} from "./models/pages"

function App(){
    const publicPages = PAGES.filter((page) => !page.requiresAuth());
    const protectedPages = PAGES.filter((page) => page.requiresAuth());
    return(
        <Routes>
            {publicPages.map((page) => (
                <Route key={page.pageId} path ={page.route} element={page.render()}/>
            ))}
            <Route element={<ProtectedRoute/>}>
                {protectedPages.map((page) => (
                    <Route key={page.pageId} path ={page.route} element={page.render()}/>
                ))}
            </Route>
            <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
    );
}

export default App;