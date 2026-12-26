// Canvas component
/**
 * \file            PaperCanvas.js
 * \brief           Paper.js integration in react to provide svg display and interaction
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
import React from 'react';
import AppContext from './AppContext.js';
import paper from 'paper';
import mouseState from './mouseState.js';
import mouseMode from './mouseMode.js'
import patterns from '../patterns/patterns.js'
import PaperCanvasSelection from './PaperCanvasSelection.js';
import { standalone } from './standalone';
import { editorString } from './editorStrings';
import {
  applyDraftSettings, clearActiveBrowserDraft, getDraftSettings, getNewProjectSettings,
  projectFilename, readRecentProject, removeRecentProject, saveBrowserDraft,
} from './browserDraft';
import { readBrowserPreference, saveBrowserPreference } from './browserPreferences';
import { importProjectSettings } from './projectSettingsFile';

const MAX_DRAWING_HISTORY = 30;



class PaperCanvas extends React.Component {
  static contextType = AppContext;

  constructor(props) {

    super(props);
    this.divref = React.createRef();
    this.canvasRef = React.createRef();
    this.viewportRef = React.createRef();
    const zoom = standalone && Number(readBrowserPreference('zoom'));
    this.state = { viewZoom: [1, 1.5, 2, 3].includes(zoom) ? zoom : 1, panning: false };
    this.draftSettings = '';
    this.pendingDraft = null;
    this.draftWrite = null;
    this.draftSaveFailed = false;
    this.projectId = props.initialDraft?.id;
    this.projectName = props.initialDraft?.untitled ? null : projectFilename(props.initialDraft?.name);
    this.projectChange = null;
    this.projectSwitch = null;
    this.undoDrawings = [];
    this.redoDrawings = [];
    this.historyDrawing = null;
    this.dragEdited = false;
    this.panStart = null;

    this.mouseDown = this.mouseDown.bind(this);
    this.mouseUp = this.mouseUp.bind(this);
    this.mouseMove = this.mouseMove.bind(this);
    this.resize = this.resize.bind(this);
    this.OnPaperParamChange = this.OnPaperParamChange.bind(this);

    this.temporesize = this.temporesize.bind(this);
    this.delayedresize = this.delayedresize.bind(this);
    this.resizeanddelay = this.resizeanddelay.bind(this);
    this.importSvg = this.importSvg.bind(this);
    this.addTxt = this.addTxt.bind(this);

    this.setMouseMode = this.setMouseMode.bind(this);
    this.setPositionCurrent = this.setPositionCurrent.bind(this);
    this.setAngleCurrent = this.setAngleCurrent.bind(this);
    this.setScaleCurrent = this.setScaleCurrent.bind(this);
    
    this.exportJSON = this.exportJSON.bind(this);
    //this.handleKeyPress = this.handleKeyPress.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);

    this.testPaper1 = this.testPaper1.bind(this);
    this.testPaper2 = this.testPaper2.bind(this);
    this.testPaper3 = this.testPaper3.bind(this);
    this.testPaper4 = this.testPaper4.bind(this);
    this.testPaper5 = this.testPaper5.bind(this);
    this.loadPatterns = this.loadPatterns.bind(this);



    this.rotate = false;
    this.mousemode = mouseMode.MOVE;
    this.pixelRatio = 1;
    this.mousex = -1;
    this.mousey = -1;
    this.clicked_down = null;
    this.orig_scale = 1;
    this.resizeAnchor = null;
    this.rotationDrag = null;
    this.timer = null;
    this.counter = 0;
    this.patternsvg = [];

    this.paperpattern = new paper.PaperScope();
    this.paperpattern.setup(new this.paperpattern.Size(512, 512));

    /* selection rectangle */
    this.paperselect_node = null;
    this.selecttool_end = null;
    this.selecttool_start = null;
    this.selected = new PaperCanvasSelection(this);

    /* init Selection change callback registry */
    this.onSelectedChangeCallback = [];
  }
  resize() {

    // force canvas to render 1px x 1px 
    this.forceCanvasPixelSize();

    // compute ratio from screen element size
    this.computeRatio();

    // apply computed ratio to paper rendering
    this.paperActiveLayerSetScaling(this.pixelRatio);

    return;
  }

  checksize() {
    if (this.saved_width === null) {
      this.saved_width = this.canvasRef.current.offsetWidth;
    }
    if (this.saved_height === null) {
      this.saved_height = this.canvasRef.current.offsetHeight;
    }
  }

  temporesize() {
    if (this.timer !== null) {

      clearInterval(this.timer);
      this.timer = null;
    }
    // hmm !! delayed some resize to respond to navigation resize !!!!
    this.counter = 2;
    this.timer = setInterval(() => {
      this.delayedresize();
    }, 100);

  }

  delayedresize() {
    if (this.counter > 0) {
      this.counter--;

    }
    else if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
      this.counter = 0;
    }

    this.resize();
  }

  OnPaperParamChange() {
    //console.log ("onpaperchange " + this.context.Params.Paper.width + " " + 
    //    this.context.Params.Paper.height + " " + 
    //    this.context.Params.Paper.usablewidth + " " + 
    //    this.context.Params.Paper.usableheight);
    this.resize();
    this.deleteFrame();
    this.initFrame();
  }

  RegisterSelectedChangeCallback(cbk) {
    // add callback to registered callback list
    this.onSelectedChangeCallback.push(cbk);
  }

  UnRegisterSelectedChangeCallback(cbk) {
    // unregister callback
    for (let i = 0; i < this.onSelectedChangeCallback.length; i++) {
      if (this.onSelectedChangeCallback[i] === cbk) {
        this.onSelectedChangeCallback.splice(i, 1);
        return;
      }
    }
  }

  SignalSelectedChangeCallback(paperselection) {
    // call every registered callback
    this.onSelectedChangeCallback.map((e) => e(paperselection));
  }

  forceCanvasPixelSize() {
    let canvasWidth = this.canvasRef.current.offsetWidth /*/ window.devicePixelRatio*/;
    let canvasHeight = this.canvasRef.current.offsetHeight /*/ window.devicePixelRatio*/;
    //let parentheight = this.divref.current.offsetHeight;
    //let parentwidth = this.divref.current.offsetWidth;

    //console.log ("canvas new size", canvasWidth, canvasHeight, parentwidth, parentheight);
    this.paper.project.view.viewSize = [canvasWidth, canvasHeight];
  }
  computeRatio() {
    const viewport = standalone ? this.viewportRef.current : this.canvasRef.current;
    const canvasWidth = viewport.offsetWidth;
    const canvasHeight = viewport.offsetHeight;
    let xratio = canvasWidth / this.context.Params.Paper.width;
    let yratio = canvasHeight / this.context.Params.Paper.height;
    let pixelMillimeterRatio = Math.min(xratio, yratio);

    this.pixelRatio = pixelMillimeterRatio;
  }
  paperActiveLayerSetScaling(scaling) {
    // reset matrix transformation on global view
    this.paper.project.activeLayer.matrix.reset();

    // set the new scaling
    this.setScaling(scaling);

    // init some parameters in global view
    this.paper.project.activeLayer.name = "paper";
    this.paper.project.activeLayer.applyMatrix = false;
    this.paper.project.activeLayer.pivot = this.paper.project.activeLayer.bounds.center;
    this.paper.project.activeLayer.rotate(0);

    // reset matrix offset
    this.setOffset(0, 0);
  }

  getpatternsvg() {
    return this.patternsvg;
  }
  loadPatterns() {
    this.patternsvg = [];
    for (let pat of patterns) {
      this.paperpattern.project.importSVG(pat.data, (item) => {
        console.log("loaded pattern in offscreen canvas" + pat.fname);
        item.strokeScaling = false;
        item.pivot = item.bounds.topLeft;
        item.name = pat.fname;
        item.position = new this.paper.Point(0, 0);
        item.visible = false;
        this.patternsvg.push(item);
      });



    }
  }

  initPaper() {
    // force canvas to render 1px x 1px 
    this.forceCanvasPixelSize();
    // compute aspect ratio
    this.computeRatio();
    // apply ratio on view
    this.paperActiveLayerSetScaling(this.pixelRatio);

    // setup callback for mouse events
    this.paper.view.on('mousemove', this.mouseMove);
    this.paper.view.on('mouseup', this.mouseUp);
    this.paper.view.on('mousedown', this.mouseDown);
    if (!standalone)
      this.paper.view.on('keyup', this.handleKeyUp);
  }
  initFrame() {
    let bounds = new this.paper.Path.Rectangle(0, 0, this.context.Params.Paper.width, this.context.Params.Paper.height);
    bounds.strokeWidth = 1;
    bounds.strokeColor = 'black';
    bounds.scaling = 1;
    bounds.strokeScaling = false;
    bounds.locked = true;
    bounds.name = "paperbox";
    this.paper.project.activeLayer.addChild(bounds);

    bounds = new this.paper.Path.Rectangle(0, 0, this.context.Params.Paper.usablewidth, this.context.Params.Paper.usableheight);
    bounds.strokeWidth = 1;
    bounds.strokeColor = 'red';
    bounds.scaling = 1;
    bounds.strokeScaling = false;
    bounds.locked = true;
    bounds.name = "utilbox";
    this.paper.project.activeLayer.addChild(bounds);

  }
  deleteFrame() {
    let todel = [];
    for (let i = 0; i < this.paper.project.activeLayer.children.length; i++) {
      //console.log("scan " + i);
      if (this.paper.project.activeLayer.children[i].locked === true) {
        todel.push(this.paper.project.activeLayer.children[i]);
        //console.log("delete " + i);
      }
    }
    todel.forEach(element => {
      //console.log("delete " + element);
      element.remove();
    });

  }

  componentDidMount() {

    this.paper = new paper.PaperScope();

    this.paper.setup(this.canvasRef.current);
    console.log(this.canvasRef.current);
    this.paper.activate();


    this.paper.settings.insertItems = true;
    this.paper.settings.handleSize = 8;

    this.initPaper();
    this.initFrame();
    this.context.SetPaper(this.paper);
    this.context.SetPaperCanvas(this);

    // setup callback event for canvas size update
    window.addEventListener('resize', () => {
      this.resizeanddelay();
    });
    //console.log ("componentdidMount papercanvas.js");
    this.resize();

    //register global resize callback
    this.context.SetResizeCB(this.resizeanddelay);
    if (standalone) {
      this.applyViewZoom();
      this.draftSettings = JSON.stringify(getDraftSettings(this.context));
      let history;
      if (this.props.initialDraft) {
        try {
          this.importJSON(this.props.initialDraft.drawing, false);
          history = this.props.initialDraft.history;
          if (this.projectId)
            this.props.onDraftStatus('draftSaved');
          else
            this.recordDraft();
        } catch {
          this.props.onDraftStatus('draftUnavailable');
        }
        this.props.onDraftReady(true);
      }
      this.resetDrawingHistory(history);
    }
  }

  componentDidUpdate() {
    if (!standalone)
      return;

    const settings = JSON.stringify(getDraftSettings(this.context));
    if (this.projectChange) {
      const change = this.projectChange;
      this.projectChange = null;
      this.OnPaperParamChange();
      if (change === 'new') {
        this.draftSettings = settings;
      } else {
        this.recordDraft();
      }
    } else if (this.draftSettings !== settings) {
      this.recordDraft();
    }
  }

  async waitForProjectSwitch() {
    try {
      await this.projectSwitch;
    } catch {
      // A failed switch leaves the previous drawing available.
    }
  }

  async openProjectFile(source, filename) {
    await this.waitForProjectSwitch();
    try {
      await this.ensureDraftSaved();
    } catch {
      return false;
    }
    this.importJSON(source, false);
    this.projectId = null;
    this.projectName = filename;
    this.resetDrawingHistory();
    this.recordDraft();
    return true;
  }

  async openRecentProject(id) {
    const project = await readRecentProject(id);
    if (!project)
      throw new Error('Project is unavailable');

    await this.ensureDraftSaved();
    this.importJSON(project.drawing, false);
    this.projectId = project.id;
    this.projectName = project.untitled ? null : projectFilename(project.name);
    this.resetDrawingHistory(project.history);
    this.props.onProjectName(this.projectName);
    this.projectChange = 'restore';
    applyDraftSettings(this.context, this.props.louis, project.settings);
  }

  async openProjectSettings(source) {
    const settings = importProjectSettings(source, this.props.louis);
    await this.waitForProjectSwitch();
    this.projectChange = 'settings';
    applyDraftSettings(this.context, this.props.louis, settings);
  }

  async ensureDraftSaved() {
    await this.draftWrite;
    if (this.draftSaveFailed)
      throw new Error('The current project could not be saved');
  }

  async newBrowserProject() {
    await this.ensureDraftSaved();
    await clearActiveBrowserDraft();
    this.DeleteAll(false);
    this.resetDrawingHistory();
    this.projectId = null;
    this.projectName = null;
    this.props.onProjectName(null);
    this.projectChange = 'new';
    applyDraftSettings(this.context, this.props.louis, getNewProjectSettings(), readBrowserPreference('brailleTable'));
    this.props.onDraftStatus('');
  }

  async removeBrowserProject(id) {
    await this.draftWrite;
    await removeRecentProject(id);
    if (this.projectId === id)
      this.props.onDraftStatus('');
  }

  drawingSnapshot() {
    const layers = this.paper.project.exportJSON({ precision: 8, asString: false });
    const contents = layers[0]?.[0] === 'dictionary' ? layers[1] : layers;
    for (const [, layer] of contents) {
      // Omit view transforms and the editor's temporary frames and selection overlay.
      delete layer.matrix;
      delete layer.pivot;
      if (layer.children) {
        layer.children = layer.children.filter(([, item]) =>
          !(item?.locked && ['paperbox', 'utilbox', 'select', 'selection'].includes(item.name))
        );
      }
    }
    return JSON.stringify(layers);
  }

  notifyHistoryChange() {
    this.context.setDrawingHistory({ undo: this.undoDrawings.length > 0, redo: this.redoDrawings.length > 0 });
  }

  resetDrawingHistory(history) {
    this.undoDrawings = history?.undo?.slice(-MAX_DRAWING_HISTORY) ?? [];
    this.redoDrawings = history?.redo?.slice(-MAX_DRAWING_HISTORY) ?? [];
    this.historyDrawing = this.drawingSnapshot();
    this.notifyHistoryChange();
  }

  restoreDrawingHistory(action) {
    const [from, to] = action === 'undo'
      ? [this.undoDrawings, this.redoDrawings]
      : [this.redoDrawings, this.undoDrawings];
    if (!from.length || this.projectSwitch || this.dragEdited)
      return;

    this.importJSON(from[from.length - 1], false);
    to.push(this.historyDrawing);
    from.pop();
    this.historyDrawing = this.drawingSnapshot();
    this.notifyHistoryChange();
    this.signalSelectedChange();
    this.recordDraft();
  }

  recordDraft = () => {
    if (!standalone)
      return;

    try {
      const drawing = this.drawingSnapshot();
      if (this.historyDrawing !== drawing) {
        if (this.historyDrawing !== null) {
          this.undoDrawings.push(this.historyDrawing);
          if (this.undoDrawings.length > MAX_DRAWING_HISTORY)
            this.undoDrawings.shift();
          this.redoDrawings = [];
          this.notifyHistoryChange();
        }
        this.historyDrawing = drawing;
      }

      this.draftSettings = JSON.stringify(getDraftSettings(this.context));
      this.projectId ??= window.crypto.randomUUID();
      if (!this.projectName) {
        const artwork = this.paper.project.activeLayer.children.find(
          item => !item.locked && /\.svg$/i.test(item.name || '')
        );
        this.projectName = artwork?.name;
      }
      this.props.onProjectName(this.projectName);
      this.pendingDraft = {
        id: this.projectId,
        name: this.projectName || projectFilename(editorString(this.context.Locale, 'untitledProject')),
        untitled: !this.projectName,
        updatedAt: Date.now(),
        drawing, settings: JSON.parse(this.draftSettings),
        history: { undo: [...this.undoDrawings], redo: [...this.redoDrawings] },
      };
      if (!this.draftWrite)
        this.draftWrite = this.flushDraft();
    } catch {
      this.draftSaveFailed = true;
      this.props.onDraftStatus('draftUnavailable');
    }
  };

  async flushDraft() {
    this.props.onDraftStatus('draftSaving');
    try {
      while (this.pendingDraft) {
        const draft = this.pendingDraft;
        this.pendingDraft = null;
        await saveBrowserDraft(draft);
      }
      this.draftSaveFailed = false;
      this.props.onDraftStatus('draftSaved');
    } catch {
      this.draftSaveFailed = true;
      this.pendingDraft = null;
      this.props.onDraftStatus('draftUnavailable');
    } finally {
      this.draftWrite = null;
    }
  }
  resizeanddelay() {
    //console.log ("resizeanddelay");
    this.resize(); 
    this.temporesize();
  }
  setMouseMode(val) {
    //this.rotate = val;
    this.mousemode = val;
  }
  getMouseMode() {
    //return this.rotate;
    return this.mousemode;
  }

  //
  // Set the x,y position of the selected item
  setPositionCurrent(x, y) {


    if (this.selected) {
      //this.selected.position.x = x;
      //this.selected.position.y = y;
      this.selected.setAbsolutePosition(x, y);
      this.signalSelectedChange();
      this.recordDraft();
    }
  }

  //
  // set rotation angle of the selected item
  //
  setAngleCurrent(angle) {
    if (this.selected) {
      //this.selected.position.x = x;
      //this.selected.position.y = y;
      this.selected.setAbsoluteAngle(angle);
      this.signalSelectedChange();
      this.recordDraft();
    }
  }

  //
  // Set scale of the selected item
  setScaleCurrent(s) {
    if (this.selected) {
      this.selected.setAbsoluteScale(s);
      this.signalSelectedChange();
      this.recordDraft();
    }
  }
  
  //
  // Unselect all children of the given element
  deselectChildren(element) {
    if (element.bounds)
      element.bounds.selected = false;
    if (element.children)
      for (let i = 0; i < element.children.length; i++) {
        element.children[i].selected = false;
        if (element.children[i].bounds)
          element.children[i].bounds.selected = false;
        if (element.children[i].children) this.deselectChildren(element.children[i]);
      }
  }

  //
  // Unselect all
  deselectAll() {
    this.paper.project.deselectAll();
    this.deselectChildren(this.paper.project.activeLayer);

    if (this.selected)
      this.selected.deselect();


    this.signalSelectedChange();
  }


  EnumeratePaperItem(item, callback) {
    if (!item.visible || item.locked === true)
      return;

    if (item.className === 'Shape') {
      callback(item);
    }

    if ((item.className === 'Path' ||
      item.className === 'CompoundPath') && item.strokeWidth > 0.001) {
      callback(item);
    }

    if (!item.children) {
      return;
    }
    for (let child of item.children) {
      this.EnumeratePaperItem(child, callback);
    }
  }

  getStrokeColorList() {
    let fcolors = {};
    let colorlist = [];
    this.EnumeratePaperItem(this.paper.project.activeLayer, (item) => {

      if (item.strokeColor) {
        let csscolor = 'rgb(' + Math.round(item.strokeColor.red * 255) + ',' + Math.round(item.strokeColor.green * 255) + ',' + Math.round(item.strokeColor.blue * 255) + ')';
        fcolors[item.strokeColor] = csscolor;
      }
    });

    for (const color in fcolors) {
      colorlist.push({ color: color, csscolor: fcolors[color] });
    }
    console.log(colorlist);
    return (colorlist);
  }
  getFillColorList() {
    let fcolors = {};
    let colorlist = [];
    this.EnumeratePaperItem(this.paper.project.activeLayer, (item) => {

      if (item.fillColor) {
        // todo: take account of alpha channel
        let csscolor = '';
        if (item.fillColor.alpha) {
          csscolor = 'rgb(' + Math.round(item.fillColor.red * 255) + ','
            + Math.round(item.fillColor.green * 255) + ','
            + Math.round(item.fillColor.blue * 255) + ','
            + Math.round(item.fillColor.alpha * 255) + ')';
        }
        else {
          csscolor = 'rgb(' + Math.round(item.fillColor.red * 255) + ',' + Math.round(item.fillColor.green * 255) + ',' + Math.round(item.fillColor.blue * 255) + ')';

        }

        fcolors[item.fillColor] = csscolor;
      }
    });

    for (const color in fcolors) {
      console.log("color :" + color);
      colorlist.push({ color: color, csscolor: fcolors[color] });
    }
    console.log(colorlist);
    return (colorlist);
  }

  addTxt(txt) {
    this.deselectAll();

    let text = new paper.PointText({
      point: [this.context.Params.Paper.width / 2,
      this.context.Params.Paper.height / 2],
      justification: 'left',
      content: txt,
      fillColor: '#000000b0',
      fontFamily: 'Courier New',
      fontWeight: 'bold',
      fontSize: 11
    });
    text.applyMatrix = false;
    text.selected = false;
    text.bounds.selected = false;
    text.pivot = [0, -10];
    text.locked = false;
    this.paper.project.activeLayer.addChild(text);


    this.signalSelectedChange();
    this.recordDraft();
  }

  importSvg(data, fname) {
    const project = this.paper.project;
    const place = item => {
      item.strokeScaling = false;
      item.pivot = item.bounds.topLeft;
      item.position = new this.paper.Point(
        (this.context.Params.Paper.width - item.bounds.width) / 2,
        (this.context.Params.Paper.height - item.bounds.height) / 2
      );
      item.bounds.selected = false;

      if (item.bounds.width > this.context.Params.Paper.width ||
          item.bounds.height > this.context.Params.Paper.height) {
        item.scaling = Math.min(this.context.Params.Paper.width / item.bounds.width,
          this.context.Params.Paper.height / item.bounds.height);
        item.position.x = 0;
        item.position.y = 0;
      }

      item.name = fname;
      item.locked = false;
    };

    project.activate();
    if (!standalone) {
      const item = project.importSVG(data, place);
      project.activeLayer.addChild(item);
      return item;
    }

    const document = new DOMParser().parseFromString(data, "image/svg+xml");
    const source = document.documentElement;
    if (source.localName !== "svg" || document.querySelector("parsererror"))
      throw new Error("Invalid SVG document");

    const item = project.importSVG(source, { insert: false });
    if (!item || item.isEmpty())
      throw new Error("No SVG artwork found");

    place(item);
    project.activeLayer.addChild(item);
    this.recordDraft();
    return item;
  }

  DeleteAll(saveDraft = true) {

    this.paper.activate();
    this.selected = new PaperCanvasSelection(this);
    this.deselectAll();

    this.paper.project.clear();
    this.initPaper();


    this.paper.project.activeLayer.applyMatrix = false;
    this.paper.project.activeLayer.scaling = this.pixelRatio;
    this.paper.project.activeLayer.pivot = this.paper.project.activeLayer.bounds.center;

    this.deleteFrame();
    this.initFrame();
    if (saveDraft)
      this.recordDraft();
  }
  SelectedDelete() {
    if (this.selected.isCurrentSelection()) {
      // hide selection rectangle
      this.selected.hideSelection();

      // delete items
      this.selected.deletePaperItems();

      // signal change
      this.signalSelectedChange();
      this.recordDraft();
    }
  }
  SelectedUp() {
    if (this.selected.isCurrentSelection()) {
      this.selected.bringToFront();
      this.recordDraft();
    }
  }
  SelectedDown() {
    if (this.selected.isCurrentSelection()) {
      this.selected.sendToBack();
      this.recordDraft();
    }
  }

  SelectedAlignBottom ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedAlignBottom();
      this.recordDraft();
    }
  }
  SelectedAlignCenterH ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedAlignCenterH();
      this.recordDraft();
    }
  }
  SelectedAlignCenterV ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedAlignCenterV();
      this.recordDraft();
    }
  }
  SelectedAlignLeftH ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedAlignLeftH();
      this.recordDraft();
    }
  }

  SelectedAlignRightH ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedAlignRightH();
      this.recordDraft();
    }
  }
  
  SelectedAlignTop ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedAlignTop();
      this.recordDraft();
    }
  }

  SelectedDispatchH ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedDispatchH();
      this.recordDraft();
    }
  }
  
  SelectedDispatchV ()
  {
    if (this.selected.isCurrentSelection()) {
      this.selected.SelectedDispatchV();
      this.recordDraft();
    }
  }

  /*
  handleKeyPress(event) {
    console.log(`Key "${event.key}" pressed [event: keydown]`)
  }
    */

  handleKeyUp(event) {
    console.log(`Key "${event.key}" pressed [event: keyup]`)
    if (this.selected.isCurrentSelection()) {
      if (event.key === "up") {
        this.selected.offsetPosition(0, -1);
        this.selected.updateSelectionDisplay();
        this.signalSelectedChange();
      }
      else if (event.key === "down") {
        this.selected.offsetPosition(0, 1);
        this.selected.updateSelectionDisplay();
        this.signalSelectedChange();
      }
      else if (event.key === "right") {
        this.selected.offsetPosition(1, 0);
        this.selected.updateSelectionDisplay();
        this.signalSelectedChange();
      }
      else if (event.key === "left") {
        this.selected.offsetPosition(-1, 0);
        this.selected.updateSelectionDisplay();
        this.signalSelectedChange();
      }
    }


  }

  exportJSON() {
    this.paper.activate();
    this.deselectAll();

    this.deleteFrame();
    let data = this.paper.project.exportJSON({
      precision: 2,
      asString: true
    });
    this.initFrame();
    return data;
  }

  importJSON(data, saveDraft = true) {

    this.paper.activate();
    const project = this.paper.project;
    if (standalone) {
      // Let Paper.js read the file in an isolated project before touching the drawing.
      const candidate = new this.paper.Project();
      try {
        const imported = candidate.importJSON(data);
        const layers = Array.isArray(imported) ? imported : [imported];
        if (!layers.length || layers.some(layer => !(layer instanceof this.paper.Layer)
            || layer.project !== candidate))
          throw new Error("Invalid project layers");

        project.activate();
        this.deselectAll();
        this.selected.hideSelection();
        project.clear();
        for (const layer of layers)
          project.addLayer(layer);
        project.layers[project.layers.length - 1].activate();
      } finally {
        candidate.remove();
        project.activate();
      }
    } else {
      project.clear();
      this.initPaper();
      const emptyLayer = project.activeLayer;
      project.importJSON(data);
      emptyLayer.remove();
    }

    // reset new layer transform matrix
    this.paper.project.activeLayer.matrix.reset();

    this.paper.project.activeLayer.applyMatrix = false;
    this.paper.project.activeLayer.pivot = this.paper.project.activeLayer.bounds.topLeft;
    this.paper.project.activeLayer.scaling = this.pixelRatio;

    // rebuild paper frame
    this.deleteFrame();
    this.initFrame();
    this.temporesize();
    if (saveDraft)
      this.recordDraft();
  }

  selectItemById(id) {
    const item = this.paper.project.activeLayer.children.find(
      candidate => candidate.id === id && candidate.visible && !candidate.locked
    );
    if (item) {
      this.selected.setItems([item]);
      this.selected.createSelectionDisplay();
      this.context.setMultipleSelection(false);
      this.signalSelectedChange();
    }
  }

  signalSelectedChange() {
    if (this.selected.isCurrentSelection()) {
      this.context.setSelected(this.selected);
      this.context.setPosition(this.selected.getSelectionPositionArray());
      this.context.setSize(this.selected.getSelectionSizeArray());
      this.context.setAngle(this.selected.getSelectionAngle());
      this.context.setScale(this.selected.getSelectionScalePercent());

      this.SignalSelectedChangeCallback(this.selected);

    }
    else {
      this.context.setSelected(null); // clear selection in context
      this.SignalSelectedChangeCallback(null); // signal selection cleared
    }


  }
  getPaperItemAngle(item) {
    if (Array.isArray(item))
      return (0.0);
    if (item.children)
      return (item.children[0].rotation);

    return (item.rotation);
  }

  getPaperItemScalePercent(item) {
    if (Array.isArray(item))
      return (100.0);
    if (item.children)
      return (item.children[0].scaling.x * 100);

    return (item.scaling.x * 100);
  }

  getPaperItemsContainedInRect(x1, y1, x2, y2) {
    let rect = new this.paper.Rectangle(x1, y1, x2 - x1, y2 - y1);
    let contained = [];

    console.log("selection rect ", rect);
    if (this.paper.project.activeLayer.children) {
      // enumerate all high level svg element
      for (let child of this.paper.project.activeLayer.children) {
        // test if selection rectangle contain the svg element
        if (rect.contains(child.bounds)) {
          console.log("found item:", child);
          contained.push(child);
        }
      }
    }
    return contained;
  }

  getItemHit(mousepoint) {

    // search clicked item with paper hittest
    let clicked = this.paper.project.activeLayer.hitTest(mousepoint,
      {
        stroke: true,
        bounds: true,
        fill: true,
        tolerance: this.paper.settings.hitTolerance
      });
    if (!clicked) {
      // search if item is in item bound
      this.paper.project.getItem({
        recursive: true,
        bounds: bounds => bounds.contains(this.paper.project.activeLayer.globalToLocal(mousepoint)),
        match: item => {

          if (item.locked === false && item.className !== "Layer") {
            if (!clicked || item.isAbove(clicked)) {
              clicked = item;
            }
          }
          return false;
        },
      });


    }

    let item = null;

    // ensure clicked is really an item
    if (clicked) {
      if (clicked.item)
        item = clicked.item;
      else
        item = clicked;
    }

    // get the item itself, not a child of the visible item
    // SVG can contain many child items (path ...)
    if (item) {

      console.log('clicked:' + item);

      // get svg from item
      while (item.parent != null) {
        if (item.parent.className === 'Layer') break;

        item = item.parent;
      }

      return (item);


    }
    else
      return (null);


  }
  translateSelection(selection, delta) {
    if (this.selected.isCurrentSelection) {
      this.selected.offsetPosition(delta.x, delta.y);
    }
  }

  mouseMove(event) {
    this.mousex = event.point.x / this.paper.project.activeLayer.scaling.x;
    this.mousey = event.point.y / this.paper.project.activeLayer.scaling.y;
    if (this.mouse_state === mouseState.SELECT) {
      // we are drawing a selection rectangle

      // save end point
      this.selecttool_end = { x: 0, y: 0 };
      this.selecttool_end.x = event.point.x / this.paper.project.activeLayer.scaling.x;
      this.selecttool_end.y = event.point.y / this.paper.project.activeLayer.scaling.y;

      // create selection rectangle
      if (this.paperselect_node === null) {
        // create selection rectangle
        let item = new this.paper.Path.Rectangle(
          this.selecttool_start.x,
          this.selecttool_start.y,
          1,
          1
        );
        item.strokeWidth = 1;
        item.dashArray = [4, 10];
        item.strokeColor = 'blue';
        item.fillColor = null;
        item.scaling = 1;
        item.strokeScaling = false;
        item.locked = true;
        item.name = "select";
        this.paperselect_node = this.paper.project.activeLayer.addChild(item);
        console.log("creating item :", this.paperselect_node);
      }
      else {
        // update selection rectangle => force right / down direction
        let width = this.selecttool_end.x - this.selecttool_start.x;
        let height = this.selecttool_end.y - this.selecttool_start.y;
        if (width < 1)
          width = 1;
        if (height < 1)
          height = 1;
        this.paperselect_node.bounds.width = width;
        this.paperselect_node.bounds.height = height;
      }
    }
    else if (this.selected.isCurrentSelection() &&
      this.mouse_state === mouseState.MOVE) {
      switch (this.mousemode) {
        case mouseMode.MOVE:
          {
            // compute delta
            let delta = new this.paper.Point(0, 0);
            delta.x = event.delta.x / this.paper.project.activeLayer.scaling.x;
            delta.y = event.delta.y / this.paper.project.activeLayer.scaling.y;

            //apply delta to selection
            this.selected.offsetPosition(delta.x, delta.y);
          }
          break;

        case mouseMode.ROTATE:
        case mouseMode.ROTATE_45: {
          const drag = this.rotationDrag;
          if (drag) {
            const point = this.paper.project.activeLayer.globalToLocal(event.point);
            const direction = point.subtract(drag.center);
            if (!direction.isZero()) {
              drag.freeAngle += drag.direction.getDirectedAngle(direction);
              drag.direction = direction;
              const step = this.mousemode === mouseMode.ROTATE_45 ? 45 : (event.modifiers.shift ? 90 : 0);
              const angle = step
                ? Math.round(drag.freeAngle / step) * step
                : drag.freeAngle;
              this.selected.rotateBy(angle - drag.appliedAngle, drag.center);
              drag.appliedAngle = angle;
            }
          }
          break;
        }

        case mouseMode.SCALE: {
          if (!this.resizeAnchor)
            break;

          const point = this.paper.project.activeLayer.globalToLocal(event.point);
          const startDistance = this.clicked_down.getDistance(this.resizeAnchor);
          const distance = point.getDistance(this.resizeAnchor);
          if (startDistance > 0 && distance > 0)
            this.selected.setAbsoluteScale(this.orig_scale * distance / startDistance);

          break;
        }
        default:
          console.error("Incorrect value in this.mousemode");
          break;
      }

      this.dragEdited = true;
      // update selection rectangle position
      this.selected.updateSelectionDisplay();

      // signal selection has changed
      this.signalSelectedChange();
    }
  }

  mouseUp(event) {

    // remove selection rectangle
    if (this.paperselect_node) {
      this.paperselect_node.remove();
    }

    if (this.mouse_state === mouseState.SELECT) {
      // check if something in selection rectangle
      if (this.selecttool_start && this.selecttool_end) {
        let selections = this.getPaperItemsContainedInRect(
          this.selecttool_start.x, this.selecttool_start.y,
          this.selecttool_end.x, this.selecttool_end.y)
        
          if (selections.length > 0) {
            this.selected.setItems(selections);
            this.selected.createSelectionDisplay(); // display the global selection rectangle

            this.signalSelectedChange();
        }
      }
    }

    if (this.dragEdited) {
      this.dragEdited = false;
      this.recordDraft();
    }
    this.mouse_state = mouseState.NONE;
    this.resizeAnchor = null;
    this.rotationDrag = null;

    // clear selection rectangle values 
    this.selecttool_start = null;
    this.selecttool_end = null;
    this.paperselect_node = null;
    
    if (this.selected.getSelectionCount() > 1)
      this.context.setMultipleSelection(true);
    else
      this.context.setMultipleSelection(false);
  }

  mouseDown(event) {
    let mousepos = new this.paper.Point(event.point);

    mousepos.x = event.point.x / this.paper.project.activeLayer.scaling.x;
    mousepos.y = event.point.y / this.paper.project.activeLayer.scaling.y;

    if (this.selected.isCurrentSelection()) {
      if (this.selected.hitTest(mousepos)) {
        this.mouse_state = mouseState.MOVE;
        const point = this.paper.project.activeLayer.globalToLocal(event.point);

        if (this.mousemode === mouseMode.SCALE &&
            this.selected.getSelectionClassname() !== "PointText") {
          this.clicked_down = point;
          this.orig_scale = this.selected.getSelectionScale();
          this.resizeAnchor = this.selected.getTopLeftPosition();
        } else if (this.mousemode === mouseMode.ROTATE || this.mousemode === mouseMode.ROTATE_45) {
          const center = this.selected.getRotationCenter();
          const angle = this.selected.getSelectionAngle();
          this.rotationDrag = {
            center,
            direction: point.subtract(center),
            freeAngle: angle,
            appliedAngle: angle,
          };
        }

        this.signalSelectedChange();
      }
      else {
        let contained = this.getItemHit(event.point);
            
        if (event.event.ctrlKey) {
          if (contained !== null) {
            // start a selection with the clicked item


            // CTRL key is activated, we should add the selected item
            if (this.selected.getSelectionCount() > 0) {
              let selection = this.selected.getItems();
              if (selection) {
                // selection exist, add the item to it
                selection.push(contained);
                this.selected.setItems(selection);
              }
              else {
                // selection is empty, just set the item
                this.selected.setItems([contained]);
              }
            }
            else {
              this.selected.setItems([contained]);
            }
            this.selected.createSelectionDisplay(); // display the global selection rectangle

            this.signalSelectedChange();
          }
          else {
            // clear current selection
            this.deselectAll();
            this.selected.hideSelection();
            this.mouse_state = mouseState.NONE;  
          }
          
        }
        else
        {

          // clear current selection
          this.deselectAll();
          this.selected.hideSelection();
          this.mouse_state = mouseState.NONE;
        }
      }

    }
    else {
      let contained = this.getItemHit(event.point);
     
      if (contained !== null) {
        // start a selection with the clicked item
        if (event.event.ctrlKey)
        {
          // CTRL key is activated, we should add the selected item
          if (this.selected.getSelectionCount () > 0)
          {
            let selection = this.selected.getItems ();
            if (selection)
            {
              // selection exist, add the item to it
              selection.push(contained);
              this.selected.setItems(selection);
            }
            else
            {
              // selection is empty, just set the item
              this.selected.setItems([contained]); 
            }  
          }
          else
          {
            this.selected.setItems([contained]);  
          }
        }
        else
        {
          // simple selection, replace any existing selection
          this.selected.setItems([contained]);
        }
        this.selected.createSelectionDisplay(); // display the global selection rectangle

        this.signalSelectedChange();
      }
      else {
        // nothing under the mouse => start a selection rectangle
        this.selecttool_start = { x: 0, y: 0 };
        this.selecttool_start.x = event.point.x / this.paper.project.activeLayer.scaling.x;
        this.selecttool_start.y = event.point.y / this.paper.project.activeLayer.scaling.y;
        this.selecttool_end = null;
        this.paperselect_node = null;

        this.mouse_state = mouseState.SELECT;
        //console.log("switch to rectangle select mode", this.selecttool_start);
      }

    }
  }

  mouseDownold(event) {
    if (this.selected) {
      //console.log ("selected:", this.selected);
      // an item is selected
      this.clicked_down = this.paper.project.activeLayer.globalToLocal(event.point);
      this.orig_scale = this.selected.getSelectionScale();

      let handle = this.selected.hitTest(
        this.clicked_down,
        {
          handles: true,
          selected: true,
          bounds: true,
          tolerance: this.paper.settings.handleSize
        }
      );

      if (handle) {
        console.log('!!!!!!!!!!!!!!!!!!!!!!! handle hit');
      } else {

        handle = this.selected.hitTest(
          this.paper.project.activeLayer.globalToLocal(event.point)
        );

        if (handle) {
          console.log("handle detected !!!");
          this.mouse_state = mouseState.MOVE;
        }
        else {
          console.log("check with bounds");
          if (this.selected.bounds.contains(this.paper.project.activeLayer.globalToLocal(event.point))) {
            console.log("clicked in bounds => move");
            this.mouse_state = mouseState.MOVE;
          }
          else {
            console.log("nothing selected");
            this.deselectAll();
          }
        }
      }
    }
    else {
      let clicked = this.paper.project.activeLayer.hitTest(event.point,
        {
          stroke: true,
          bounds: true,
          fill: true,
          tolerance: this.paper.settings.hitTolerance
        });
      if (!clicked) {

        this.paper.project.getItem({
          recursive: true,
          bounds: bounds => bounds.contains(this.paper.project.activeLayer.globalToLocal(event.point)),
          match: item => {

            if (item.locked === false && item.className !== "Layer") {
              if (!clicked || item.isAbove(clicked)) {
                clicked = item;
              }
            }
            return false;
          },
        });
        let mousepos = new this.paper.Point(event.point);
        mousepos.x = event.point.x / this.paper.project.activeLayer.scaling.x;
        mousepos.y = event.point.y / this.paper.project.activeLayer.scaling.y;

        //console.log(mousepos);
        //console.log(this.paper.project.activeLayer.globalToLocal(event.point));
        //console.log(event.point);
        //console.log(clicked);
      }

      let item = null;
      if (clicked) {
        if (clicked.item)
          item = clicked.item;
        else
          item = clicked;
      }

      if (item) {

        //console.log('clicked:' + item);

        // get svg from item
        while (item.parent != null) {
          if (item.parent.className === 'Layer') break;

          item = item.parent;
          //console.log(item.className);
        }
        //console.log(item.className);
        item.bounds.selected = true;
        this.selected = item;

        this.signalSelectedChange();


      } else {
        this.deselectAll();
        // start a selection rectangle

        this.selecttool_start = { x: 0, y: 0 };
        this.selecttool_start.x = event.point.x / this.paper.project.activeLayer.scaling.x;
        this.selecttool_start.y = event.point.y / this.paper.project.activeLayer.scaling.y;
        this.selecttool_end = null;
        this.paperselect_node = null;

        this.mouse_state = mouseState.SELECT;
        console.log("switch to rectangle select mode", this.selecttool_start);
      }
    }

  }
  setOffset(x, y) {
    let mat = this.paper.project.activeLayer.matrix;
    mat.tx = x;
    mat.ty = y;
    this.paper.project.activeLayer.matrix = mat;
  }
  setScaling(s) {
    let mat = this.paper.project.activeLayer.matrix;
    mat.a = s;
    mat.d = s;
    this.paper.project.activeLayer.matrix = mat;
  }
  testPaper1() {

    let canvasWidth = this.canvasRef.current.offsetWidth /*/ window.devicePixelRatio*/;
    let canvasHeight = this.canvasRef.current.offsetHeight /*/ window.devicePixelRatio*/;

    this.paper.view.viewSize = [canvasWidth, canvasHeight];
  }
  testPaper2() {
    // getc context
    let ctx = this.canvasRef.current.getContext('2d');
    console.log(ctx);
    console.log(ctx.getTransform());
    ctx.beginPath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "blue";
    ctx.moveTo(0, 0); // Begin first sub-path
    ctx.lineTo(2048, 2048);
    ctx.strokeStyle = "yellow";
    ctx.moveTo(0, 0); // Begin second sub-path
    ctx.lineTo(this.context.Params.Paper.width, this.context.Params.Paper.height);
    ctx.moveTo(0, -10); // Begin second sub-path
    ctx.lineTo(this.context.Params.Paper.width * 2, this.context.Params.Paper.height * 2 - 10);

    ctx.moveTo(0, this.context.Params.Paper.height * this.pixelRatio); // Begin second sub-path
    ctx.lineTo(this.context.Params.Paper.width * this.pixelRatio, this.context.Params.Paper.height * this.pixelRatio); // Begin second sub-path
    ctx.lineTo(this.context.Params.Paper.width * this.pixelRatio, 0); // Begin second sub-path
    ctx.stroke();

    ctx.beginPath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "orange";
    for (let i = 0; i < 9; i++) {
      ctx.moveTo(i * 100 + 20, i * 100 + 20);
      ctx.lineTo(i * 100 + 20, i * 100 + 120);
      ctx.lineTo(i * 100 + 120, i * 100 + 120);
      ctx.lineTo(i * 100 + 120, i * 100 + 20);
      ctx.lineTo(i * 100 + 20, i * 100 + 20);

    }
    ctx.stroke();
  }
  testPaper3() {
    let bounds = new this.paper.Path.Rectangle(0, 0, this.context.Params.Paper.width, this.context.Params.Paper.height);
    bounds.strokeWidth = 1;
    bounds.strokeColor = 'green';
    bounds.scaling = 1;
    bounds.strokeScaling = false;
    bounds.locked = true;
    bounds.name = "paperbox";

    let line = new this.paper.Path.Line(0, 0, this.context.Params.Paper.width, this.context.Params.Paper.height);
    line.strokeWidth = 1;
    line.strokeColor = 'green';
    line.scaling = 1;
    line.strokeScaling = false;
    line.locked = true;
    this.paper.project.activeLayer.addChild(bounds);
    this.paper.project.activeLayer.addChild(line);

    bounds = new this.paper.Path.Rectangle(100, 100, 100, 100);
    bounds.strokeWidth = 1;
    bounds.strokeColor = 'green';
    bounds.scaling = 1;
    bounds.strokeScaling = false;
    bounds.selected = true;
    bounds.locked = true;
    bounds.name = "testbox";
    this.paper.project.activeLayer.addChild(bounds);
  }
  testPaper4() {


    let size = this.paper.view.viewSize;
    let bounds = new this.paper.Path.Rectangle(0, 0, size.width / this.pixelRatio, size.height / this.pixelRatio);
    console.log("papersize =" + this.paper.view.size);
    console.log("ratio " + this.pixelRatio);
    console.log("size = " + size.width / this.pixelRatio + " " + size.height / this.pixelRatio);

    bounds.strokeWidth = 8;
    bounds.strokeColor = 'red';
    bounds.scaling = 1;
    bounds.strokeScaling = false;
    bounds.locked = true;
    bounds.name = "paperbox";
    this.paper.project.activeLayer.addChild(bounds);
  }
  testPaper5() {
    this.resize();
  }

  renderDebug(render) {


    return (
      <>
        <button onClick={this.testPaper1} className="btn btn-blue">Test paper 1</button>
        <button onClick={this.testPaper2} className="btn btn-blue">Test paper 2</button>
        <button onClick={this.testPaper3} className="btn btn-blue">Test paper 3</button>
        <button onClick={this.testPaper4} className="btn btn-blue">Test paper 4</button>
        <button onClick={this.testPaper5} className="btn btn-blue">Test paper 5</button>
      </>
    );
  }
  applyViewZoom = () => {
    const { viewZoom } = this.state;
    this.forceCanvasPixelSize();
    this.paper.project.view.matrix.set(viewZoom, 0, 0, viewZoom, 0, 0);
    if (viewZoom === 1)
      this.viewportRef.current.scrollTo(0, 0);
  };

  setViewZoom(viewZoom) {
    saveBrowserPreference('zoom', viewZoom);
    this.setState(({ panning }) => ({ viewZoom, panning: viewZoom > 1 && panning }), this.applyViewZoom);
  }

  startPan = event => {
    if (!this.state.panning || event.pointerType !== 'mouse' || event.button !== 0)
      return;

    const viewport = event.currentTarget;
    this.panStart = {
      x: event.clientX + viewport.scrollLeft,
      y: event.clientY + viewport.scrollTop,
    };
    viewport.setPointerCapture(event.pointerId);
  };

  movePan = event => {
    if (this.panStart) {
      event.currentTarget.scrollTo(
        this.panStart.x - event.clientX,
        this.panStart.y - event.clientY
      );
    }
  };

  endPan = () => {
    this.panStart = null;
  };

  handleCanvasKey = event => {
    const direction = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
    if (direction && this.selected.isCurrentSelection()) {
      event.preventDefault();
      this.selected.offsetPosition(...direction);
      this.selected.updateSelectionDisplay();
      this.signalSelectedChange();
      this.recordDraft();
    }
  };

  renderBrowserCanvas() {
    const { viewZoom, panning } = this.state;
    const { Angle, GetLocaleString, Locale, Selected } = this.context;
    const text = key => editorString(Locale, key);
    const angle = Selected?.getSelectionCount() === 1 ? `${Angle.toFixed(2)}°` : '—';
    return (
      <div className="editor-canvas-frame">
        <div className="editor-canvas-controls" role="group" aria-label={text('canvasView')}>
          <button type="button" onClick={() => this.setViewZoom(1)}>{text('fitPage')}</button>
          <label>
            {text('zoom')}
            <select aria-label={text('zoom')} value={viewZoom} onChange={event => this.setViewZoom(Number(event.target.value))}>
              {[1, 1.5, 2, 3].map(value => <option key={value} value={value}>{value * 100}%</option>)}
            </select>
          </label>
          <button
            type="button"
            aria-pressed={panning}
            disabled={viewZoom === 1}
            onClick={() => this.setState({ panning: !panning })}
          >
            {text('pan')}
          </button>
          <span className="editor-canvas-angle">
            {GetLocaleString('position.angle')}: <span dir="ltr">{angle}</span>
          </span>
        </div>
        <div
          className={'editor-canvas-viewport' + (panning ? ' is-panning' : '')}
          ref={this.viewportRef}
          dir="ltr"
          tabIndex={panning ? 0 : undefined}
          role="region"
          aria-label={text('canvasView')}
          onPointerDown={this.startPan}
          onPointerMove={this.movePan}
          onLostPointerCapture={this.endPan}
        >
          <div id="falsediv" ref={this.divref} style={{ width: `${viewZoom * 100}%`, height: `${viewZoom * 100}%` }}>
            <canvas
              id={this.props.Id}
              ref={this.canvasRef}
              tabIndex={panning ? -1 : 0}
              aria-label={text('paper')}
              onKeyDown={this.handleCanvasKey}
            >
              {this.props.children}
            </canvas>
          </div>
        </div>
      </div>
    );
  }

  render() {
    if (standalone)
      return this.renderBrowserCanvas();

    return (
      <>
        <div id="falsediv" ref={this.divref} onKeyUp={this.handleKeyUp}>
          <canvas id={this.props.Id} ref={this.canvasRef} /*onKeyDown={this.handleKeyPress}*/ resize hdpi>
            {this.props.children}
          </canvas>

        </div>
        {/*this.renderDebug()*/}
      </>
    );
  }
}
export default PaperCanvas;
