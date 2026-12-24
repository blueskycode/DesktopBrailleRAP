/**
 * \file            layout.js
 * \brief           Define the application display layout
 */

/*
 * GNU GENERAL PUBLIC LICENSE
 *
 * Permission is hereby granted, free of charge, to any person
 * obtaining a copy of this software and associated documentation
 * files (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge,
 * publish, distribute, sublicense, and/or sell copies of the Software,
 * and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS LICENSED UNDER
 *                  GNU GENERAL PUBLIC LICENSE
 *                   Version 3, 29 June 2007
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE
 * AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
 * WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
 * OTHER DEALINGS IN THE SOFTWARE.
 *
 * This file is part of DesktopBrailleRAP software.
 *
 * SPDX-FileCopyrightText: 2025-2026 Stephane GODIN <stephane@braillerap.org>
 * 
 * SPDX-License-Identifier: GPL-3.0 
 */
    
import { useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import AppContext from "./components/AppContext";
import { editorString } from "./components/editorStrings";
import mouseMode from "./components/mouseMode";
import PaperCanvas from "./components/PaperCanvas";
import Toolbar from "./pages/Toolbar";
import { previewBuild, standalone } from "./components/standalone";
import wordmark from "./assets/salvage-garden-wordmark.webp";
import "./editor.css";

import { projectFilename } from './components/browserDraft';

const sections = [
    ["/", "menu.home"],
    ["/file", "menu.file"],
    ["/addsvg", "menu.svg"],
    ["/addtext", "menu.text"],
    ["/position", "menu.position"],
    ["/pattern", "menu.pattern"],
    ["/print", "menu.print"],
    ["/parameter", "menu.param"],
    ["/data", "menu.data"]
];

const modeLabels = {
    [mouseMode.MOVE]: "move",
    [mouseMode.ROTATE]: "rotate",
    [mouseMode.ROTATE_45]: "rotate45",
    [mouseMode.SCALE]: "scale"
};

const Layout = ({ initialDraft, draftUnavailable, louis }) => {
    const { GetLocaleString, GetLocaleDir, ForceResize, GetBackend, AppTheme, Locale, MouseMode } = useContext(AppContext);
    const location = useLocation();
    const [draftReady, setDraftReady] = useState(!initialDraft);
    const [projectName, setProjectName] = useState(initialDraft?.untitled ? null : projectFilename(initialDraft?.name));
    const [draftStatus, setDraftStatus] = useState(draftUnavailable ? 'draftUnavailable' : '');
    const [hoveredTool, setHoveredTool] = useState('');
    const [focusedTool, setFocusedTool] = useState('');

    const panelRef = useRef(null);
    useEffect(() => {
        if (standalone && panelRef.current)
            panelRef.current.scrollTop = 0;
    }, [location.pathname]);


    useEffect(() => {
        ForceResize();
    }, [location, ForceResize]);

    useEffect(() => {
        if (standalone) {
            document.documentElement.lang = Locale;
            document.title = 'BrailleRAP Editor';
        }
    }, [Locale]);

    const exitRequest = async (event) => {
        event.preventDefault();
        const backend = GetBackend();
        const confirmed = await backend.confirm_dialog("DesktopBrailleRAP", GetLocaleString("app.confirquit"));
        if (confirmed === true || confirmed === 'true')
            backend.quit();
    };

    return (
        <div className={AppTheme + ' AppContain' + (standalone ? ' browser-editor' : '')}>
            <div className={standalone ? 'editor-shell' : 'grid grid-rows-[6rem_55rem_1rem] grid-cols-[1fr_1fr] box-border border-0'} dir={GetLocaleDir()}>
                <header className={standalone ? 'editor-header' : 'row-start-1 row-end-2 col-span-2 box-border overflow-clip'}>
                    {standalone && (
                        <div className="editor-brand">
                            <img className="editor-wordmark" src={wordmark} alt="Salvage Garden" />
                            <p className="editor-brand-title">BrailleRAP Editor</p>
                            {previewBuild && (
                                <div className="editor-preview-links">
                                    <span className="editor-preview">Preview</span>
                                    <a href="https://blueskycode.github.io/braillerap-editor/">{editorString(Locale, 'liveSite')}</a>
                                </div>
                            )}
                        </div>
                    )}
                    <nav className={standalone ? 'editor-nav' : undefined}>
                        <ul className="flex justify-start gap-2">
                            {sections.map(([path, label]) => (
                                <li className="relative" key={path}>
                                    <NavLink to={path} end={path === "/"} className="MenuLink">
                                        {standalone && path === "/print" ? editorString(Locale, 'dotPreview') : GetLocaleString(label)}
                                    </NavLink>
                                </li>
                            ))}
                            {standalone && (
                                <li className="relative">
                                    <NavLink to="/help" className="MenuLink">{editorString(Locale, 'help')}</NavLink>
                                </li>
                            )}
                            {!standalone && (
                                <li className="relative">
                                    <Link onClick={exitRequest} className="MenuLink">{GetLocaleString("menu.exit")}</Link>
                                </li>
                            )}
                        </ul>
                    </nav>
                    <Toolbar onToolHover={setHoveredTool} onToolFocus={setFocusedTool} />
                </header>

                <section
                    className={standalone ? 'editor-canvas' : 'col-start-1 col-end-2 row-start-2 row-end-3 overflow-clip relative'}
                    aria-label={standalone ? editorString(Locale, 'paper') : undefined}
                >
                    <PaperCanvas
                        Id="canvasid"
                        initialDraft={initialDraft}
                        louis={louis}
                        onDraftStatus={setDraftStatus}
                        onProjectName={setProjectName}
                        onDraftReady={setDraftReady}
                    />
                </section>
                <main ref={panelRef} className={standalone ? 'editor-panel' : 'col-start-2 col-end-3 row-start-2 row-end-3 mx-2 overflow-x-clip overflow-y-scroll relative'}>
                    {draftReady && <Outlet />}
                </main>
                {standalone && (
                    <footer className="editor-status">
                        <span className="editor-status-mode">
                            {editorString(Locale, 'activeTool')} · {editorString(Locale, modeLabels[MouseMode])}
                        </span>
                        <span className="editor-status-project">
                            {editorString(Locale, 'currentProject')} <strong>{projectName || editorString(Locale, 'untitledProject')}</strong>
                        </span>
                        <span data-tool-hint>{hoveredTool || focusedTool || editorString(Locale, 'toolGuide')}</span>
                        {draftStatus && <span role="status">{editorString(Locale, draftStatus)}</span>}
                        <span className="editor-version">
                            {editorString(Locale, 'version')} {process.env.REACT_APP_VERSION}
                        </span>
                    </footer>
                )}
            </div>
        </div>
    );
};

export default Layout;
