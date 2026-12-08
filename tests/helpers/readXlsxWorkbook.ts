import { strFromU8, unzipSync } from 'fflate';

export type ParsedXlsxWorkbook = {
    SheetNames: string[];
    Sheets: Record<string, Array<Array<string | number>>>;
};

function decodeXmlEntities(text: string): string {
    return text
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&');
}

function colRefToIndex(colRef: string): number {
    let idx = 0;
    for (const ch of colRef) {
        idx = idx * 26 + (ch.charCodeAt(0) - 64);
    }
    return idx - 1;
}

function parseWorksheetRows(xml: string): Array<Array<string | number>> {
    const rows: Array<Array<string | number>> = [];
    const rowRe = /<row r="(\d+)">([\s\S]*?)<\/row>/g;
    let rowMatch: RegExpExecArray | null;
    while ((rowMatch = rowRe.exec(xml)) !== null) {
        const row: Array<string | number> = [];
        const cellRe = /<c r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g;
        let cellMatch: RegExpExecArray | null;
        while ((cellMatch = cellRe.exec(rowMatch[2])) !== null) {
            const colIdx = colRefToIndex(cellMatch[1]);
            const attrs = cellMatch[2];
            const inner = cellMatch[3];
            if (/t="inlineStr"/.test(attrs)) {
                const tMatch = inner.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/);
                row[colIdx] = tMatch ? decodeXmlEntities(tMatch[1]) : '';
            } else if (/t="n"/.test(attrs)) {
                const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
                row[colIdx] = vMatch ? Number(vMatch[1]) : Number.NaN;
            }
        }
        for (let i = 0; i < row.length; i += 1) {
            if (row[i] === undefined) row[i] = '';
        }
        rows.push(row);
    }
    return rows;
}

export function readXlsxWorkbook(input: ArrayBuffer | Uint8Array): ParsedXlsxWorkbook {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const entries = unzipSync(bytes);
    const workbookXml = strFromU8(entries['xl/workbook.xml']);
    const SheetNames: string[] = [];
    const Sheets: Record<string, Array<Array<string | number>>> = {};
    const sheetRe = /<sheet name="([^"]+)" sheetId="(\d+)"/g;
    let match: RegExpExecArray | null;
    let index = 1;
    while ((match = sheetRe.exec(workbookXml)) !== null) {
        const name = decodeXmlEntities(match[1]);
        const sheetXml = strFromU8(entries[`xl/worksheets/sheet${index}.xml`]);
        SheetNames.push(name);
        Sheets[name] = parseWorksheetRows(sheetXml);
        index += 1;
    }
    return { SheetNames, Sheets };
}
