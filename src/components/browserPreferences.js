const prefix = 'braillerap-editor.';

export function readBrowserPreference(name) {
    try {
        return window.localStorage.getItem(prefix + name);
    } catch {
        return null;
    }
}

export function saveBrowserPreference(name, value) {
    try {
        window.localStorage.setItem(prefix + name, value);
    } catch {
        // Current settings remain available for this session.
    }
}
