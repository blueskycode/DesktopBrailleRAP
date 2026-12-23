import AppOption from './AppOption';
import { readBrowserPreference, saveBrowserPreference } from './browserPreferences';

const databaseName = 'braillerap-editor';
const storeName = 'drafts';

// Preview and live builds can share an origin while using independent drafts.
const draftKey = () => window.location.pathname.replace(/\/+$/, '') || '/';

let database;

function openDatabase() {
    if (!database) {
        database = new Promise((resolve, reject) => {
            const request = window.indexedDB.open(databaseName, 1);
            request.onupgradeneeded = () => request.result.createObjectStore(storeName);
            request.onsuccess = () => {
                request.result.onversionchange = () => {
                    request.result.close();
                    database = undefined;
                };
                resolve(request.result);
            };
            request.onerror = () => reject(request.error);
        }).catch(error => {
            database = undefined;
            throw error;
        });
    }
    return database;
}

async function draftTransaction(mode, run) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        const request = run(transaction.objectStore(storeName), draftKey());
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error || new Error('Draft transaction cancelled'));
    });
}

const projectKey = (key, id) => [key, 'project', id];
const recentKey = (key, id) => [key, 'recent', id];
export const recentProjectsChanged = 'braillerap-recent-projects-changed';

export function projectFilename(name) {
    if (!name || /\.(brp|json|svg)$/i.test(name))
        return name;
    return name + '.brp';
}

export async function readBrowserDraft() {
    const active = await draftTransaction('readonly', (store, key) => store.get(key));
    return typeof active === 'string' ? readRecentProject(active) : active;
}

export async function saveBrowserDraft(draft) {
    const write = project => draftTransaction('readwrite', (store, key) => {
        const { id, name, updatedAt } = project;
        store.put(project, projectKey(key, id));
        store.put({ id, name, updatedAt }, recentKey(key, id));
        return store.put(id, key);
    });
    try {
        await write(draft);
    } catch (error) {
        const { history, ...currentDrawing } = draft;
        if (error.name !== 'QuotaExceededError' || !(history?.undo.length || history?.redo.length))
            throw error;
        // Keep the current drawing recoverable when the history will not fit.
        await write(currentDrawing);
    }
    window.dispatchEvent(new Event(recentProjectsChanged));
}

export async function listRecentProjects() {
    const projects = await draftTransaction('readonly', (store, key) =>
        store.getAll(IDBKeyRange.bound([key, 'recent'], [key, 'recent', []]))
    );
    return projects.sort((left, right) => right.updatedAt - left.updatedAt);
}

export function readRecentProject(id) {
    return draftTransaction('readonly', (store, key) => store.get(projectKey(key, id)));
}

export function clearActiveBrowserDraft() {
    return draftTransaction('readwrite', (store, key) => store.delete(key));
}

export async function removeRecentProject(id) {
    await draftTransaction('readwrite', (store, key) => {
        store.delete(projectKey(key, id));
        store.delete(recentKey(key, id));
        const active = store.get(key);
        active.onsuccess = () => {
            if (active.result === id)
                store.delete(key);
        };
        return active;
    });
    window.dispatchEvent(new Event(recentProjectsChanged));
}

function readNewProjectOptions() {
    try {
        return JSON.parse(readBrowserPreference('projectDefaults')) ?? {};
    } catch {
        return {};
    }
}

export function saveNewProjectOptions(options) {
    const previous = readNewProjectOptions();
    saveBrowserPreference('projectDefaults', JSON.stringify({
        ...previous,
        ...options,
        Paper: { ...previous.Paper, ...options.Paper },
    }));
}

export function getNewProjectSettings() {
    const params = structuredClone(AppOption);
    const defaults = readNewProjectOptions();
    return getDraftSettings({
        Params: { ...params, ...defaults, Paper: { ...params.Paper, ...defaults.Paper } },
        PatternAssoc: {}, PatternStrokeAssoc: {}, DashStrokeStyleAssoc: {},
        PatternFillRule: 0, ForceEdgeRule: true,
    });
}

export function applyDraftSettings(context, louis, settings, defaultTable) {
    const filename = settings?.params?.louisfilecheck || defaultTable;
    let preferredIndex;
    let englishIndex = 0;
    const count = louis.get_table_nbr();
    for (let index = 0; index < count; index++) {
        const name = louis.get_table_fname(index);
        if (name === filename) {
            preferredIndex = index;
            break;
        }
        if (name === 'en-ueb-g1.ctb')
            englishIndex = index;
    }
    const index = preferredIndex ?? englishIndex;

    if (settings) {
        context.setPatternAssoc(settings.fillPatterns);
        context.setPatternStrokeAssoc(settings.strokePatterns);
        context.setDashStrokeStyleAssoc(settings.dashStyles);
        context.setPatternFillRule(settings.fillRule);
        context.setForceEdgeRule(settings.forceEdge);
    }
    context.SetOption({
        ...context.Params,
        ...settings?.params,
        brailletbl: index,
        louisfilecheck: louis.get_table_fname(index),
    });
}

export function getDraftSettings(context) {
    const { Paper, PaperSize, PaperUsableSize, VectorSteps, SizeIndex, UsableSizeIndex,
        VectorIndex, stepvectormm, louisfilecheck } = context.Params;
    return {
        params: {
            Paper, PaperSize, PaperUsableSize, VectorSteps, SizeIndex, UsableSizeIndex,
            VectorIndex, stepvectormm, louisfilecheck,
        },
        fillPatterns: context.PatternAssoc,
        strokePatterns: context.PatternStrokeAssoc,
        dashStyles: context.DashStrokeStyleAssoc,
        fillRule: context.PatternFillRule,
        forceEdge: context.ForceEdgeRule,
    };
}
