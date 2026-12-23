import { useContext, useEffect, useState } from 'react';
import AppContext from './AppContext';
import { listRecentProjects, projectFilename, recentProjectsChanged } from './browserDraft';
import { editorString } from './editorStrings';

export default function RecentProjects() {
    const { GetPaperCanvas, Locale } = useContext(AppContext);
    const [projects, setProjects] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(false);
    const text = key => editorString(Locale, key);

    useEffect(() => {
        let active = true;
        let request = 0;
        async function refresh() {
            const version = ++request;
            try {
                const entries = await listRecentProjects();
                if (active && version === request)
                    setProjects(entries.map(entry => ({ ...entry, name: projectFilename(entry.name) })));
            } catch {
                if (active && version === request)
                    setProjects([]);
            }
        }
        refresh();
        window.addEventListener(recentProjectsChanged, refresh);
        return () => {
            active = false;
            window.removeEventListener(recentProjectsChanged, refresh);
        };
    }, []);

    async function run(action) {
        const canvas = GetPaperCanvas();
        if (!canvas || busy || canvas.projectSwitch)
            return;

        setBusy(true);
        setError(false);
        try {
            canvas.projectSwitch = action(canvas);
            await canvas.projectSwitch;
        } catch {
            setError(true);
        } finally {
            canvas.projectSwitch = null;
            setBusy(false);
        }
    }

    function remove(id) {
        if (window.confirm(text('removeRecentConfirm')))
            run(canvas => canvas.removeBrowserProject(id));
    }

    return (
        <section className="editor-recent" aria-label={text('recentProjects')}>
            <div className="editor-recent-heading">
                <h2>{text('recentProjects')}</h2>
                <button type="button" className="btn btn-blue" disabled={busy}
                    onClick={() => run(canvas => canvas.newBrowserProject())}
                >
                    {text('blankProject')}
                </button>
            </div>
            <p>{text('recentOnDevice')}</p>
            {error && <p role="alert" className="editor-file-error">{text('recentError')}</p>}
            {projects.length > 0 && (
                <ul className="editor-recent-list">
                    {projects.map(({ id, name, updatedAt }) => (
                        <li key={id}>
                            <button type="button" className="editor-recent-open" disabled={busy}
                                aria-label={text('openRecent') + ' ' + name}
                                aria-current={GetPaperCanvas()?.projectId === id ? 'true' : undefined}
                                onClick={() => run(canvas => canvas.openRecentProject(id))}
                            >{name}</button>
                            <time dateTime={new Date(updatedAt).toISOString()}>{new Date(updatedAt).toLocaleString()}</time>
                            <button type="button" className="editor-recent-remove" disabled={busy}
                                aria-label={text('removeRecent') + ' ' + name}
                                onClick={() => remove(id)}
                            >{text('removeRecent')}</button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
