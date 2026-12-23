import { useContext } from 'react';
import AppContext from '../components/AppContext';
import { editorString } from '../components/editorStrings';

const sections = [
    ['helpTabs', [
        ['menu.home', 'helpHome'],
        ['menu.file', 'helpFiles'],
        ['menu.svg', 'helpSvg'],
        ['menu.text', 'helpText'],
        ['menu.position', 'helpPosition'],
        ['menu.pattern', 'helpPatterns'],
        ['dotPreview', 'helpDots'],
        ['menu.param', 'helpOptions'],
        ['menu.data', 'helpData'],
        ['help', 'helpReference'],
    ]],
    ['tools', [
        ['move', 'helpMove'],
        ['rotate', 'helpRotate'],
        ['rotate45', 'helpRotate45'],
        ['scale', 'helpResize'],
        ['remove', 'helpDelete'],
        ['clear', 'helpClear'],
        ['helpLayerOrder', 'helpLayerOrderDetails'],
        ['helpAlignment', 'helpAlignmentDetails'],
        ['helpDistribution', 'helpDistributionDetails'],
        ['helpUndoRedo', 'helpUndoRedoDetails'],
    ]],
    ['canvasView', [
        ['fitPage', 'helpFitPage'],
        ['zoom', 'helpZoom'],
        ['pan', 'helpPan'],
    ]],
];

export default function Help() {
    const { Locale, GetLocaleString } = useContext(AppContext);
    const text = key => editorString(Locale, key);

    return (
        <article className="editor-start editor-help">
            <h1>{text('help')}</h1>
            <p>{text('helpIntro')}</p>
            {sections.map(([heading, entries]) => (
                <section key={heading}>
                    <h2>{text(heading)}</h2>
                    <dl>
                        {entries.map(([label, description]) => (
                            <div key={label}>
                                <dt>{label.startsWith('menu.') ? GetLocaleString(label) : text(label)}</dt>
                                <dd>{text(description)}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            ))}
        </article>
    );
}
