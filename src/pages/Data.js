/**
 * \file            data.js
 * \brief           Document data structure display form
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
import { Link } from 'react-router-dom';
import { standalone } from '../components/standalone';
import { editorString } from '../components/editorStrings';
import AppContext from "../components/AppContext";
import TreeView, { flattenTree } from 'react-accessible-treeview';
import cx from "classnames";
import { IoMdArrowDropright } from "react-icons/io";

const ArrowIcon = ({ isOpen, className }) => {
  const baseClass = "arrow";
  const classes = cx(
    baseClass,
    { [`${baseClass}--closed`]: !isOpen },
    { [`${baseClass}--open`]: isOpen },
    className
  );
  return <IoMdArrowDropright className={classes} />;
};

function buildTree(items, ownerId) {
  return items.filter(item => !standalone || (item.visible && !item.locked)).map(item => {
    const name = item.className === 'PointText'
      ? (standalone ? item.content : item.className + ' : ' + item.content)
      : (standalone ? item.name || item.className : [item.className, item.name].filter(Boolean).join(' '));
    const paperId = ownerId ?? item.id;
    return {
      name,
      metadata: { paperId },
      children: item.children ? buildTree(item.children, paperId) : [],
    };
  });
}

const Data = () => {
  const { GetPaper, GetPaperCanvas, GetLocaleString, Locale, Selected } = useContext(AppContext);
  const layer = GetPaper()?.project?.activeLayer;
  const items = layer ? buildTree(layer.children) : [];
  const title = GetLocaleString("menu.data");

  return (
    <>
      <h1>{title}</h1>
      {standalone && Selected?.isCurrentSelection() && (
        <Link className="underline" to="/position">{editorString(Locale, 'selectInPosition')}</Link>
      )}
      {items.length > 0 && (
        <div className="datatree">
          <TreeView
            data={flattenTree({ name: title, children: items })}
            aria-label={title}
            defaultExpandedIds={standalone ? [] : [1]}
            onNodeSelect={standalone ? ({ element, isSelected }) => {
              if (isSelected)
                GetPaperCanvas()?.selectItemById(element.metadata.paperId);
            } : undefined}
            nodeRenderer={({
              element, isBranch, isExpanded, isDisabled, getNodeProps, level, handleExpand, handleSelect,
            }) => (
              <div
                {...getNodeProps({ onClick: standalone ? handleSelect : handleExpand })}
                style={{
                  marginInlineStart: (standalone ? 16 : 40) * (level - 1),
                  opacity: isDisabled ? 0.5 : 1,
                }}
              >
                {isBranch && (
                  <span onClick={standalone ? event => {
                    event.stopPropagation();
                    handleExpand(event);
                  } : undefined}>
                    <ArrowIcon isOpen={isExpanded} />
                  </span>
                )}
                <span className="name">{element.name}</span>
              </div>
            )}
          />
        </div>
      )}
    </>
  );
};

export default Data;
