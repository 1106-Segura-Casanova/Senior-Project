// Purpose: the resources available to the front end pages, includes the API clinet, the auth session, and browser storage. A Resource has an ID, a type, an enabled state, and a set of handlers for actions. It can be opened, closed, and executed.

export class Resource {
    constructor({ resourceId, resourceType, isEnabled = true, handlers = {} }) {
        this.resourceId = resourceId;
        this.resourceType = resourceType;
        this.isEnabled = isEnabled;
        this.handlers = handlers;
    }

    open() {
        this.isEnabled = true;
        return this;
    }

    close() {
        this.isEnabled = false;
        return this;
    }

    execute(action, ...args) {
        if (!this.isEnabled) {
            throw new Error(`Resource "${this.resourceId}" is closed.`);
        }
        const handler = this.handlers[action];
        if (typeof handler !== "function") {
            throw new Error(`Resource "${this.resourceId}" has no action "${action}".`);
        }
        return handler(...args);
    }
}

// Browser storage that may be private
function storageResource(resourceId, getStore) {
    return new Resource({
        resourceId,
        resourceType: "storage",
        handlers: {
            get(key) {
                try {
                    const raw = getStore().getItem(key);
                    return raw ? JSON.parse(raw) : null;
                } catch {
                    return null;
                }
            },
            set(key, value) {
                try {
                    getStore().setItem(key, JSON.stringify(value));
                    return true;
                } catch {
                    return false;
                }
            },
            remove(key) {
                try {
                    getStore().removeItem(key);
                    return true;
                } catch {
                    return false;
                }
            }
        }
    });
}

export const sessionStore = storageResource("session-storage", () => window.sessionStorage);
export const localStore = storageResource("local-storage", () => window.localStorage);

// The signed-in Firebase session
export const authSession = new Resource({ resourceId: "auth-session", resourceType: "auth" });

export const apiClient = new Resource({
    resourceId: "api-client",
    resourceType: "api",
    handlers: { call: (fn, ...args) => fn(...args) }
});
