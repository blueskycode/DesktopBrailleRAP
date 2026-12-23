import FileSaver from 'file-saver';

export function downloadBrowserProject(canvas) {
    const data = canvas.exportJSON();
    // Keep the .brp filename on download managers that append extensions by MIME type.
    const blob = new Blob([data], { type: 'application/octet-stream' });
    FileSaver.saveAs(blob, 'page.brp');
}
