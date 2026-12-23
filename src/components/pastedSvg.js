const svgNamespace = 'http://www.w3.org/2000/svg';
const namespaceDeclaration = 'http://www.w3.org/2000/xmlns/';

// The canvas importer temporarily attaches the SVG to the page to read its styles.
// Accept self-contained vector markup, with no embedded documents or linked resources.
const vectorElements = new Set([
    'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline',
    'polygon', 'defs', 'clipPath', 'linearGradient', 'radialGradient',
    'stop', 'title', 'desc', 'text', 'tspan',
]);
const vectorAttributes = new Set([
    'id', 'class', 'version', 'viewBox', 'preserveAspectRatio', 'width', 'height',
    'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy',
    'd', 'points', 'transform', 'gradientTransform', 'gradientUnits', 'spreadMethod',
    'offset', 'clipPathUnits', 'opacity', 'fill-opacity', 'fill-rule', 'stroke-opacity',
    'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
    'stroke-dasharray', 'stroke-dashoffset', 'clip-rule', 'stop-opacity',
    'font-family', 'font-size', 'font-weight', 'text-anchor', 'dx', 'dy', 'rotate',
]);
const paintAttributes = new Set(['fill', 'stroke', 'clip-path', 'color', 'stop-color']);
const paintValue = /^(?:[a-z]+|#[a-f0-9]+|(?:rgba?|hsla?)\([\d\s.,%+/-]+\)|url\(\s*#[-\w:.]+\s*\))$/i;

export function validatePastedSvg(markup) {
    const document = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const root = document.documentElement;
    if (root.localName !== 'svg' || root.namespaceURI !== svgNamespace ||
        document.doctype || document.querySelector('parsererror') ||
        [...document.childNodes].some(node => node.nodeType === Node.PROCESSING_INSTRUCTION_NODE)) {
        throw new Error('Expected a complete SVG document');
    }

    for (const element of [root, ...root.querySelectorAll('*')]) {
        if (element.namespaceURI !== svgNamespace || !vectorElements.has(element.localName)) {
            throw new Error('Unsupported SVG element');
        }
        for (const attribute of element.attributes) {
            if (attribute.namespaceURI === namespaceDeclaration)
                continue;
            const { name, value, namespaceURI } = attribute;
            if (namespaceURI || !(vectorAttributes.has(name) ||
                (paintAttributes.has(name) && paintValue.test(value.trim())))) {
                throw new Error('Unsupported SVG attribute');
            }
        }
    }
}
