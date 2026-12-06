// Purpose: page class for the front end. A page is a route with a title and a React component to render. 
import { createElement } from "react";

import { authSession } from "./Resource";

export class Page {
    constructor({ pageId, title, route, components = [], resources = [] }) {
        this.pageId = pageId;
        this.title = title;
        this.route = route;
        this.components = components;
        this.resources = resources;
    }

    // Route path parameters
    get params() {
        return [...this.route.matchAll(/:([A-Za-z]+)/g)].map((m) => m[1]);
    }

    requiresAuth() {
        return this.resources.includes(authSession);
    }

    render(props = {}) {
        const [Component] = this.components;
        return Component ? createElement(Component, props) : null;
    }

    buildPath(params = {}) {
        return this.route.replace(/:([A-Za-z]+)/g, (_, name) => encodeURIComponent(String(params[name] ?? "")));
    }

    navigateTo(navigate, params = {}, options) {
        const missing = this.validateInput(params);
        if (missing.length > 0) {
            throw new Error(`Page "${this.pageId}" needs ${missing.join(", ")}.`);
        }
        navigate(this.buildPath(params), options);
    }

    // Returns the names of route params that are missing or blank
    validateInput(params = {}) {
        return this.params.filter((name) => params[name] === undefined || params[name] === null || params[name] === "");
    }
}
