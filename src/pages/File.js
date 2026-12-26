/**
 * \file            file.js
 * \brief           File handling application form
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
import RecentProjects from '../components/RecentProjects';
import { useContext, useRef, useState } from 'react';
import AppContext from "../components/AppContext";
import FileSaver from 'file-saver';
import { editorString } from '../components/editorStrings';
import { downloadBrowserProject } from '../components/downloadBrowserProject';
import { standalone } from '../components/standalone';
import { exportProjectSettings } from '../components/projectSettingsFile';
const pywebview_env = `${process.env.REACT_APP_PYWEBVIEW}` === "true";

const File = (props) => {

    const context = useContext(AppContext);
    const { GetPaperCanvas, GetLocaleString, GetBackend, Locale } = context;
    const [fileError, setFileError] = useState('');
    const [settingsResult, setSettingsResult] = useState(null);
    const settingsFile = useRef(null);
    const text = key => editorString(Locale, key);

    const handleExportSettings = () => {
        const blob = new Blob([exportProjectSettings(context)], {
            type: 'application/json;charset=utf-8',
        });
        FileSaver.saveAs(blob, 'braillerap-design-settings.json');
    };

    const handleImportSettings = async event => {
        const file = event.target.files[0];
        const canvas = GetPaperCanvas();
        if (!file || !canvas)
            return;

        event.target.value = '';
        try {
            await canvas.openProjectSettings(await file.text());
            setSettingsResult({ message: text('designSettingsApplied') });
        } catch {
            setSettingsResult({ error: true, message: `${text('designSettingsError')} ${file.name}` });
        }
    };

    const handleSave = async (e) => {
        e.stopPropagation();

        let canv = GetPaperCanvas();
        let backend = GetBackend ();
        if (standalone && canv) {
            downloadBrowserProject(canv);
            return;
        }

        if (canv && backend) {
            // get data from display canvas
            let data = canv.exportJSON();

            //use file download from browser in no pywebview backend
            if (pywebview_env === false || process.env.REACT_APP_LOCALWEB) {
                let blob = new Blob([data], { type: "application/json;charset=utf-8" });
                FileSaver.saveAs(blob, "page.json");
            }
            else {
                e.preventDefault();

                let dialogtitle = GetLocaleString("file.save"); //"Enregistrer";
                let filter = [
                    GetLocaleString("file.desktopfile"),     //"Fichier desktop",
                    GetLocaleString("file.all")              //"Tous"
                ]
                 let types = [
                "(*.brp)", 
                "(*.*)"
                ];
                backend.save_file(data, dialogtitle, filter);
                
                // TODO: dsplay error to user
            }

        }
    };
    const handleSaveAs = async (e) => {
        e.stopPropagation();

        let canv = GetPaperCanvas();
        let backend = GetBackend();

        if (canv && backend) {
            e.preventDefault();

            // get data from display canvas
            let data = canv.exportJSON();

            let dialogtitle = GetLocaleString("file.saveas"); //"Enregistrer sous...";
            let filter = [
                GetLocaleString("file.desktopfile"), //"Fichier desktop",
                GetLocaleString("file.all") //"Tous"
            ]
            let types = [
                "(*.brp)", 
                "(*.*)"
            ];
            await backend.saveas_file(data, dialogtitle, filter, types);
            //window.pywebview.api.saveas_file(data, dialogtitle, filter);
            // TODO: display error to the user
        }
    };
    const handleLoad = async (e) => {
        e.stopPropagation();

        let canv = GetPaperCanvas();
        let backend = GetBackend();
        if (canv && backend) {
            e.preventDefault();

            let dialogtitle = GetLocaleString("file.open"); //"Ouvrir"
            let filter = [
                GetLocaleString("file.desktopfile"), //"Fichier Desktop",
                GetLocaleString("file.all")//Tous"
            ];
            let types = [
                "(*.brp)", 
                "(*.*)"
            ];
            //let ret = await window.pywebview.api.load_file(dialogtitle, filter);
            let ret = await backend.load_file(dialogtitle, filter, types);
            console.log (ret);
            if (ret.length > 0) {
                let data = JSON.parse(ret);
                console.log (data.data.length);
                if (data.data.length > 0)
                    canv.importJSON(data.data);
            }
        }
    };

    const handleFileChange = async (event) => {
        const file = event.target.files[0];
        const canvas = GetPaperCanvas();
        if (!file || !canvas)
            return;

        event.target.value = "";
        try {
            const source = await file.text();
            if (standalone) {
                const opened = await canvas.openProjectFile(source, file.name);
                if (!opened) {
                    setFileError(editorString(Locale, 'projectOpenDraftError'));
                    return;
                }
            }
            else
                canvas.importJSON(source);
            setFileError('');
        } catch {
            setFileError(`${editorString(Locale, 'projectFileError')} ${file.name}`);
        }
    };

    return (
        <>
            <div className='flex-none lg:flex lg:flex_row no-scrollbar'>
                <div className="Group">
                    <h3>{GetLocaleString("file.save")}</h3>
                    <button onClick={handleSave} className='btn btn-blue'>{GetLocaleString("file.save")}...</button>
                    &nbsp;
                    {!standalone && <button onClick={handleSaveAs} className='btn btn-blue' disabled={! pywebview_env}>{GetLocaleString("file.saveas")}...</button>}
                </div>
                <div className="Group">
                    <h3>{GetLocaleString("file.open")}</h3>
                    {!standalone && <button onClick={handleLoad} className='btn btn-blue' disabled={! pywebview_env} >{GetLocaleString("file.open")}...</button>}
                    {pywebview_env === false && <input type="file" aria-label={GetLocaleString("file.open")} onChange={handleFileChange} className='btn btn-blue' />}
                    {fileError && <p role="alert" className="editor-file-error">{fileError}</p>}
                </div>

            </div>
            {standalone && (
                <>
                    <RecentProjects />
                    <details className="editor-advanced">
                        <summary>{text('advanced')}</summary>
                        <section className="Group" aria-labelledby="design-settings-heading">
                            <h3 id="design-settings-heading">{text('designSettings')}</h3>
                            <p>{text('designSettingsHelp')}</p>
                            <div className="editor-text-fields">
                                <button type="button" className="btn btn-blue" onClick={handleExportSettings}>{text('exportDesignSettings')}</button>
                                <button type="button" className="btn btn-blue" onClick={() => settingsFile.current.click()}>{text('importDesignSettings')}</button>
                                <input ref={settingsFile} type="file" accept=".json,application/json" hidden onChange={handleImportSettings} />
                            </div>
                            <p role={settingsResult?.error ? 'alert' : undefined} aria-live="polite">{settingsResult?.message}</p>
                        </section>
                    </details>
                </>
            )}
        </>
    );
};

export default File;
