/**
 * \file            Toolbar.js
 * \brief           Application toolbar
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
import { useContext } from 'react';
import { FaArrowsUpDownLeftRight } from "react-icons/fa6";
import { FaArrowRotateRight } from "react-icons/fa6";
import { FaArrowRotateLeft } from "react-icons/fa6";
import { FaArrowUpRightFromSquare } from "react-icons/fa6";
import { FaRegTrashCan } from "react-icons/fa6";
import { FaArrowUpWideShort } from "react-icons/fa6";
import { FaArrowDownShortWide } from "react-icons/fa6";
import { PiAlignCenterHorizontalBold } from "react-icons/pi";
import { PiAlignLeftBold } from "react-icons/pi";
import { PiAlignRightBold } from "react-icons/pi";
import { PiAlignCenterVerticalBold } from "react-icons/pi";
import { PiAlignTopBold } from "react-icons/pi";
import { PiAlignBottomBold } from "react-icons/pi";
import { PiSplitVerticalBold } from "react-icons/pi";
import { PiSplitHorizontalBold } from "react-icons/pi";
import { FaRegFile } from "react-icons/fa6";

import mouseMode from '../components/mouseMode';
import AppContext from "../components/AppContext";
import { editorString } from "../components/editorStrings";
import { standalone } from "../components/standalone";

const Rotate45Icon = props => (
    <span className="editor-rotate-step" aria-hidden="true">
        <FaArrowRotateRight {...props} />
        <span>+</span>
    </span>
);

const Toolbar = ({ onToolHover, onToolFocus }) => {
    const {MouseMode, setMouseMode,GetPaperCanvas, GetLocaleString, GetBackend, MultipleSelection, Locale, drawingHistory} = useContext(AppContext);

    // 
    // set mode to positioning
    //
    const handleSetMove = () => {
        let canv = GetPaperCanvas ();
        if (canv)
        {
          setMouseMode(mouseMode.MOVE);
          canv.setMouseMode(mouseMode.MOVE);
        }
    }
    // 
    // set mode to rotate
    //
    const handleSetRotate = mode => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        setMouseMode(mode);
        canv.setMouseMode(mode);
      }
    }

    // 
    // set mode to rotate
    //
    const handleSetScale = () => {
      
      let canv = GetPaperCanvas ();
      if (canv)
      {
        setMouseMode(mouseMode.SCALE);
        canv.setMouseMode(mouseMode.SCALE);
      }
    }
    //
    // delete selected object
    //
    const handleDelete = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedDelete ();
      }
    }

    // 
    // clear the project
    //
    const handleDeleteAll = async () => {
      let canv = GetPaperCanvas ();
      // TODO: move the confirmation command to shared PaperCanvas
      if (canv)
      {
        if (GetBackend().isbackendready() && ! process.env.REACT_APP_LOCALWEB)
        {
          let test = await GetBackend ().confirm_dialog ("DesktopBrailleRAP", GetLocaleString("toolbar.confirm.deleteall"));
          console.log (test);
          if (test === true)
          {
            canv.DeleteAll ();
          }  
        }
        else if (window.confirm(GetLocaleString("toolbar.confirm.deleteall")) === true) 
        {
          canv.DeleteAll ();
        }
      }
    }
    //
    // move selected object up in Z order
    //
    const handleUp = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedUp ();
      }
    }
    //
    // move selected object down in Z order
    //
    const handleDown = () => {
      
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedDown ();
      }
    }

    const handleAlignLeftH = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedAlignLeftH ();
      }
    }

    const handleAlignCenterH = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedAlignCenterH ();
      }
    }

    const handleAlignRightH = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedAlignRightH ();
      }
    }

    const handleAlignTop = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedAlignTop ();
      }
    }

    const handleAlignCenterV = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedAlignCenterV ();
      }
    }

    const handleAlignBottom = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedAlignBottom ();
      }
    }

    const handleDispatchH = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedDispatchH ();
      }
    }

    const handleDispatchV = () => {
      let canv = GetPaperCanvas ();
      if (canv)
      {
        canv.SelectedDispatchV ();
      }
    }
    

    const groups = [
        [
            { label: 'move', Icon: FaArrowsUpDownLeftRight, action: handleSetMove, mode: mouseMode.MOVE },
            { label: 'rotate', Icon: FaArrowRotateRight, action: () => handleSetRotate(mouseMode.ROTATE), mode: mouseMode.ROTATE },
            ...(standalone ? [{
                label: 'rotate45', Icon: Rotate45Icon, action: () => handleSetRotate(mouseMode.ROTATE_45),
                mode: mouseMode.ROTATE_45, hint: 'helpRotate45',
            }] : []),
            { label: 'scale', Icon: FaArrowUpRightFromSquare, action: handleSetScale, mode: mouseMode.SCALE }
        ],
        [{ label: 'remove', Icon: FaRegTrashCan, action: handleDelete }],
        [{ label: 'clear', Icon: FaRegFile, action: handleDeleteAll }],
        [
            { label: 'forward', Icon: FaArrowUpWideShort, action: handleUp },
            { label: 'backward', Icon: FaArrowDownShortWide, action: handleDown }
        ],
        [
            { label: 'alignLeft', Icon: PiAlignLeftBold, action: handleAlignLeftH },
            { label: 'alignCenterH', Icon: PiAlignCenterHorizontalBold, action: handleAlignCenterH },
            { label: 'alignRight', Icon: PiAlignRightBold, action: handleAlignRightH },
            { label: 'alignTop', Icon: PiAlignTopBold, action: handleAlignTop },
            { label: 'alignCenterV', Icon: PiAlignCenterVerticalBold, action: handleAlignCenterV },
            { label: 'alignBottom', Icon: PiAlignBottomBold, action: handleAlignBottom }
        ],
        [
            { label: 'distributeV', Icon: PiSplitVerticalBold, action: handleDispatchV },
            { label: 'distributeH', Icon: PiSplitHorizontalBold, action: handleDispatchH }
        ]
    ];
    if (standalone) {
        groups.push([
            { label: 'undo', Icon: FaArrowRotateLeft, action: () => GetPaperCanvas()?.restoreDrawingHistory('undo'), enabled: drawingHistory.undo },
            { label: 'redo', Icon: FaArrowRotateRight, action: () => GetPaperCanvas()?.restoreDrawingHistory('redo'), enabled: drawingHistory.redo }
        ]);
    }

    return (
        <div className="toolbar" role="group" aria-label={editorString(Locale, 'tools')}>
            {groups.map((group, index) => (
                <span className="editor-tool-group" key={group[0].label}>
                    {!standalone && index > 0 && ' '}
                    {group.map(({ label, Icon, action, mode, enabled, hint: hintKey }) => {
                        const name = editorString(Locale, label);
                        const needsMultiple = enabled === undefined && index >= 4;
                        const disabled = enabled === false || (needsMultiple && !MultipleSelection);
                        let hint = name;
                        if (disabled && needsMultiple)
                            hint += ' · ' + editorString(Locale, 'selectMultiple');
                        else if (hintKey)
                            hint += ' · ' + editorString(Locale, hintKey);
                        return (
                            <span
                                key={label}
                                className="editor-tool"
                                title={hint}
                                onPointerEnter={() => onToolHover?.(hint)}
                                onPointerLeave={() => onToolHover?.('')}
                            >
                                <button
                                    type="button"
                                    className="btntbar btn-light"
                                    onClick={action}
                                    onFocus={() => onToolFocus?.(hint)}
                                    onBlur={() => onToolFocus?.('')}
                                    aria-label={name}
                                    aria-pressed={mode === undefined ? undefined : MouseMode === mode}
                                    disabled={disabled}
                                >
                                    <Icon aria-hidden="true" className={MouseMode === mode ? "toolbar_active" : ""} />
                                </button>
                            </span>
                        );
                    })}
                </span>
            ))}
        </div>
    );
};

export default Toolbar;
