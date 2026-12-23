import React, { useState } from 'react';
import AppContext from './AppContext';
import AppOption from './AppOption.js';

import mouseMode from './mouseMode.js';
import LocaleString from './localestring.js';
import Backend from './backend.js';
import { standalone } from './standalone';
import { readBrowserPreference, saveBrowserPreference } from './browserPreferences';

let paperinstance = null;
let papercanvas = null;
let louis = null;

let position = [0, 0];
let size = [0, 0];
let mousemode = mouseMode.MOVE;
let angle = 0;
let selected = null;
let localedata = new LocaleString();
const browserLanguageKey = 'braillerap-editor-language';
if (standalone) {
    localedata.setLocaleCode('en');
    try {
        localedata.setLocaleCode(window.localStorage.getItem(browserLanguageKey));
    } catch {
        // The editor also runs when browser storage is disabled.
    }
}
const locale = localedata.getLocaleCode();
const savedTheme = standalone && readBrowserPreference('theme');
const browserTheme = ['normal', 'thdark', 'thlight'].includes(savedTheme) ? savedTheme : 'normal';
const params = standalone ? { ...structuredClone(AppOption), lang: locale, theme: browserTheme } : AppOption;
let scale = 100;
let backend = new Backend();
let resize_cb = null;
let pattern_assoc = {};
let pattern_assoc_stroke = {};
let pattern_assoc_stroke_style = {};
let pattern_fill_rule = 0;
let force_edge_rule = true;
let runtime_options = standalone ? { path_svg: "", path_patterns: "" } : {};

const AppContextWrapper = (props) => {
    const [MouseMode, setMouseMode] = useState(mousemode);
    const [Position, setPosition] = useState(position);
    const [Size, setSize] = useState(size);
    const [Angle, setAngle] = useState(angle);
    const [Scale, setScale] = useState(scale);
    const [Params, setParams] = useState(params);
    const [Selected, setSelected] = useState(selected);
    const [Locale, setLocale] = useState(locale);
    const [PatternAssoc, setPatternAssoc] = useState(pattern_assoc);
    const [PatternStrokeAssoc, setPatternStrokeAssoc] = useState(pattern_assoc_stroke);
    const [DashStrokeStyleAssoc, setDashStrokeStyleAssoc] = useState(pattern_assoc_stroke_style);
    const [PatternFillRule, setPatternFillRule] = useState(pattern_fill_rule);
    const [ForceEdgeRule, setForceEdgeRule] = useState(force_edge_rule);
    const [NeedParamCheck, setNeedParamCheck] = useState(false);
    const [MultipleSelection, setMultipleSelection] = useState(false);
    const [drawingHistory, setDrawingHistory] = useState({ undo: false, redo: false });
    const [AppTheme, setAppTheme] = useState(standalone ? browserTheme : "normal");

    function setPaper(paper) {
        paperinstance = paper;
        console.log("setpaper:" + paper);
    }
    function getPaper() {
        return paperinstance;
    }
    function getLocaleData() {
        console.log("localedata in context:" + localedata);

        return (localedata);
    }
    function setAppLocale(localecode) {
        console.log("setAppLocale:" + localecode);
        localedata.setLocaleCode(localecode);
        const language = localedata.getLocaleCode();
        setLocale(language);
        if (standalone) {
            try {
                window.localStorage.setItem(browserLanguageKey, language);
            } catch {
                // Keep the selected language for this session.
            }
        }
    }

    function setPaperCanvas(pcanvas) {
        papercanvas = pcanvas;
    }
    function getPaperCanvas() {
        return (papercanvas);
    }
    function setLouis(louiswrap) {
        louis = louiswrap;
    }
    function getLouis() {
        return (louis);
    }
    function setOption(opt) {
        setParams(opt);
        console.log ("option receive in app context");           
        if (!standalone)
            backend.gcode_set_parameters(opt);
    }

    function getLocaleString(id) {
        return localedata.getLocaleString(id);

    }
    function getLocaleDir() {
        return localedata.getLocaleDir();
    }
    function getBrailleReverse() {
        return localedata.getBrailleReverse();
    }
    function getBackend() {
        return backend;
    }
    function resize_forced_cb() {
        if (resize_cb != null)
            resize_cb();
    }
    function set_resize_cb(func) {
        resize_cb = func;
    }

    function _SetRuntimeOptions(opt) {
        runtime_options = opt;
    }
    function _GetRuntimeOptions() {
        return runtime_options;
    }

    return (
        <AppContext.Provider value={{
            message: "message",
            SetPaper: setPaper,
            GetPaper: getPaper,
            SetPaperCanvas: setPaperCanvas,
            GetPaperCanvas: getPaperCanvas,
            SetLouis: setLouis, GetLouis: getLouis,
            SetOption: setOption,
            GetLocaleData: getLocaleData,
            SetAppLocale: setAppLocale,
            GetLocaleString: getLocaleString,
            GetLocaleDir: getLocaleDir,
            GetBrailleReverse: getBrailleReverse,
            GetBackend: getBackend,
            SetResizeCB: set_resize_cb,
            ForceResize: resize_forced_cb,
            SetRuntimeOptions: _SetRuntimeOptions,
            GetRuntimeOptions: _GetRuntimeOptions,
            Position, setPosition,
            Size, setSize,
            Angle, setAngle,
            Scale, setScale,
            MouseMode, setMouseMode,
            Selected, setSelected,
            Params, setParams,
            Locale, setLocale,
            PatternAssoc, setPatternAssoc,
            PatternStrokeAssoc, setPatternStrokeAssoc,
            DashStrokeStyleAssoc, setDashStrokeStyleAssoc,
            PatternFillRule, setPatternFillRule,
            ForceEdgeRule, setForceEdgeRule,
            NeedParamCheck, setNeedParamCheck,
            MultipleSelection, setMultipleSelection,
            drawingHistory, setDrawingHistory,
            AppTheme,
            setAppTheme(theme) {
                setAppTheme(theme);
                if (standalone)
                    saveBrowserPreference('theme', theme);
            }
        }} >
            {props.children}
        </AppContext.Provider>
    );
}

export default AppContextWrapper;
