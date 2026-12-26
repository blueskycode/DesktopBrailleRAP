/**
 * \file            AddSVG.js
 * \brief           Add svg application form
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
import FileSaver from 'file-saver';
import AppContext from "../components/AppContext";
import { editorString } from "../components/editorStrings";
import { standalone } from "../components/standalone";
import { validatePastedSvg } from "../components/pastedSvg";

const pywebview_env = `${process.env.REACT_APP_PYWEBVIEW}` === "true";
const localweb_env = `${process.env.REACT_APP_LOCALWEB}` === "true";
const pastedSvgFilename = 'pasted-artwork.svg';
const exampleDogSvg = `<svg xmlns="http://www.w3.org/2000/svg"
     width="100" height="100" viewBox="0 0 100 100">
  <title>Example dog</title>
  <path fill="#603e30" d="M28 22 Q7 14 7 53 Q7 68 27 58
                         M72 22 Q93 14 93 53 Q93 68 73 58"/>
  <ellipse cx="50" cy="51" rx="30" ry="35" fill="#bc8553"/>
  <ellipse cx="50" cy="63" rx="19" ry="15" fill="#f1d3ad"/>
  <circle cx="38" cy="43" r="4" fill="#30221e"/>
  <circle cx="62" cy="43" r="4" fill="#30221e"/>
  <ellipse cx="50" cy="58" rx="8" ry="5" fill="#30221e"/>
</svg>`;


class AddSVG extends React.Component {
    static contextType = AppContext;  

    constructor(props) {
      super(props);
      this.state = {
          file: null,
          fileError: '',
          markup: '',
          markupResult: null,
      }
      
      this.handleLoad = this.handleLoad.bind(this);
      this.handleFileChange = this.handleFileChange.bind(this);
    }
    async componentDidMount() {
      // TODO get backend from context not prop
   
      this.context.ForceResize ();
    }
    /*
  const [file, setFile] = useState();
  const { GetImportSVG, GetPaperCanvas, GetLocaleString, PyWebViewReady, ForceResize} = useContext(AppContext);
*/

  async handleLoad (e) {
    e.stopPropagation();

    let canv = this.context.GetPaperCanvas();
    let backend = this.context.GetBackend ();

    if (canv && backend) {

      if (backend.isbackendready())
      {
        e.preventDefault();

        let dialogtitle = this.context.GetLocaleString ("svg.open"); //"Ouvrir"
        let filter = [
          this.context.GetLocaleString ("file.svgfile"), //"Fichier SVG",
          this.context.GetLocaleString ("file.all"), //"Tous"
        ]
        let types = [
          "(*.svg)",
          "(*.*)"
        ]

        let ret = await window.pywebview.api.import_file(dialogtitle, filter, types);
        //console.log(ret);
        if (ret.length > 0) {
          let data = JSON.parse(ret);
          console.log ("data.fname " + data.fname);
          canv.importSvg(data.data, data.fname);
        }
      }
    }
  }

  async handleLoadOld (e) {
    e.stopPropagation();

    let canv = this.context.GetPaperCanvas();
    

    if (canv && this.context.PyWebViewReady) {
      e.preventDefault();

      let dialogtitle = this.context.GetLocaleString ("svg.open"); //"Ouvrir"
      let filter = [
        this.context.GetLocaleString ("file.svgfile"), //"Fichier SVG",
        this.context.GetLocaleString ("file.all"), //"Tous"
      ]
      let types = [
        "(*.svg)",
        "(*.*)"
      ]

      let ret = await window.pywebview.api.import_file(dialogtitle, filter, types);
      //console.log(ret);
      if (ret.length > 0) {
        let data = JSON.parse(ret);
        console.log ("data.fname " + data.fname);
        canv.importSvg(data.data, data.fname);
      }
    }
  }

  async handleFileChange(e)
  {
    const file = e.target.files[0];
    const canvas = this.context.GetPaperCanvas();
    if (file && canvas) {
      e.target.value = "";
      try {
        const source = await file.text();
        await canvas.waitForProjectSwitch();
        canvas.importSvg(source, file.name);
        this.setState({file, fileError: ''});
      } catch {
        this.setState({fileError: `${editorString(this.context.Locale, 'svgFileError')} ${file.name}`});
      }
    }
  }

  handleCreate = async () => {
    const canvas = this.context.GetPaperCanvas();
    const { markup } = this.state;
    const useExample = !markup.trim();
    const source = useExample ? exampleDogSvg : markup;
    if (!canvas)
      return;

    try {
      validatePastedSvg(source);
      await canvas.waitForProjectSwitch();
      canvas.importSvg(source, useExample ? 'example-dog.svg' : pastedSvgFilename);
      this.setState({ markupResult: { key: 'svgMarkupCreated' } });
    } catch {
      this.setState({ markupResult: { key: 'svgMarkupCreateError', error: true } });
    }
  };

  handleSaveSvg = () => {
    const { markup } = this.state;
    try {
      validatePastedSvg(markup);
      FileSaver.saveAs(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }), pastedSvgFilename);
      this.setState({ markupResult: null });
    } catch {
      this.setState({ markupResult: { key: 'svgMarkupSaveError', error: true } });
    }
  };

  render ()
  {
    const text = key => editorString(this.context.Locale, key);
    const { markup, markupResult } = this.state;
    const emptyMarkup = !markup.trim();
    return (
      <>
        <h3>{this.context.GetLocaleString("svg.import")}</h3>
        
        <div>
          
          {(!pywebview_env || localweb_env) &&
            <>
              
              <input type="file" onChange={this.handleFileChange} className='btn btn-blue' accept={"image/svg+xml"} />
              <div>
                {this.state.fileError && <p role="alert" className="editor-file-error">{this.state.fileError}</p>}
                {this.state.file && `${this.state.file.name} - ${this.state.file.type} - ${this.state.file}`}
              </div>
            </>
          }
          {pywebview_env === true && 
          <button onClick={this.handleLoad} className="btn btn-blue">{this.context.GetLocaleString("svg.importfile")}...</button>
          }
        </div>
        {standalone && (
          <details className="editor-advanced">
            <summary>{text('advanced')}</summary>
            <section className="editor-svg-markup" aria-labelledby="svg-markup-heading">
              <h3 id="svg-markup-heading">{text('svgMarkup')}</h3>
              <p id="svg-markup-help">{text('svgMarkupHelp')}</p>
              <textarea
                id="svg-markup"
                aria-labelledby="svg-markup-heading"
                aria-describedby="svg-markup-help"
                placeholder={exampleDogSvg}
                rows={7}
                wrap="off"
                spellCheck={false}
                value={markup}
                onChange={event => this.setState({ markup: event.target.value, markupResult: null })}
              />
              <div className="editor-text-fields">
                <button type="button" className="btn btn-blue" onClick={this.handleCreate}>
                  {text('svgMarkupCreate')}
                </button>
                <button type="button" className="btn btn-blue" disabled={emptyMarkup} onClick={this.handleSaveSvg}>
                  {text('svgMarkupSave')}
                </button>
              </div>
              {markupResult && (
                <p role={markupResult.error ? 'alert' : 'status'} className={markupResult.error ? 'editor-file-error' : undefined}>
                  {text(markupResult.key)}
                </p>
              )}
            </section>
          </details>
        )}
      </>
    );
  }
};

export default AddSVG;
