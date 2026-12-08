import { strToU8, zipSync } from 'fflate';

export type XlsxCellValue = string | number | null | undefined;

export interface XlsxSheetInput {
    name: string;
    rows: XlsxCellValue[][];
    colWidths?: number[];
}

const INVALID_XML_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;
const INVALID_SHEET_CHARS_RE = /[:\\/?*[\]]/g;

function stripInvalidXmlChars(value: string): string {
    return value.replace(INVALID_XML_CONTROL_RE, '');
}

function escapeXml(value: string): string {
    return stripInvalidXmlChars(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function sanitizeSheetNames(sheets: XlsxSheetInput[]): string[] {
    const used = new Set<string>();
    return sheets.map((sheet, index) => {
        const cleaned = stripInvalidXmlChars(sheet.name || '')
            .replace(INVALID_SHEET_CHARS_RE, ' ')
            .replace(/^'+|'+$/g, '')
            .trim() || `Planilha${index + 1}`;
        let candidate = cleaned.slice(0, 31);
        let suffix = 2;
        while (used.has(candidate.toLowerCase())) {
            const tag = ` (${suffix++})`;
            candidate = `${cleaned.slice(0, Math.max(1, 31 - tag.length))}${tag}`;
        }
        used.add(candidate.toLowerCase());
        return candidate;
    });
}

function toColumnRef(colIndexZeroBased: number): string {
    let n = colIndexZeroBased + 1;
    let ref = '';
    while (n > 0) {
        const rem = (n - 1) % 26;
        ref = String.fromCharCode(65 + rem) + ref;
        n = Math.floor((n - 1) / 26);
    }
    return ref;
}

function buildCellXml(cellRef: string, value: XlsxCellValue): string {
    if (value === null || value === undefined || value === '') return '';
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return '';
        return `<c r="${cellRef}" t="n"><v>${value}</v></c>`;
    }
    return `<c r="${cellRef}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value))}</t></is></c>`;
}

function buildWorksheetXml(sheet: XlsxSheetInput): string {
    const colsXml = sheet.colWidths?.length
        ? `<cols>${sheet.colWidths
              .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${Math.max(1, w)}" customWidth="1"/>`)
              .join('')}</cols>`
        : '';

    const rowsXml = sheet.rows
        .map((row, rIdx) => {
            const rowNum = rIdx + 1;
            const cells = row
                .map((val, cIdx) => buildCellXml(`${toColumnRef(cIdx)}${rowNum}`, val))
                .filter(Boolean)
                .join('');
            return cells ? `<row r="${rowNum}">${cells}</row>` : `<row r="${rowNum}"/>`;
        })
        .join('');

    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        colsXml +
        `<sheetData>${rowsXml}</sheetData>` +
        '</worksheet>'
    );
}

function buildContentTypesXml(sheetCount: number): string {
    const overrides = Array.from({ length: sheetCount }, (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    ).join('');
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        overrides +
        '</Types>'
    );
}

function buildRootRelsXml(): string {
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>'
    );
}

function buildWorkbookXml(sheetNames: string[]): string {
    const sheetsXml = sheetNames
        .map((name, i) => `<sheet name="${escapeXml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join('');
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        `<sheets>${sheetsXml}</sheets>` +
        '</workbook>'
    );
}

function buildWorkbookRelsXml(sheetCount: number): string {
    const sheetRels = Array.from({ length: sheetCount }, (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    ).join('');
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheetRels +
        `<Relationship Id="rId${sheetCount + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        '</Relationships>'
    );
}

function buildStylesXml(): string {
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>'
    );
}

/**
 * Gera bytes OOXML (.xlsx) de forma síncrona sem depender do pacote `xlsx`.
 */
export function buildXlsxBytes(sheets: XlsxSheetInput[]): Uint8Array {
    if (!sheets.length) {
        throw new Error('Pelo menos uma planilha é necessária para gerar o arquivo XLSX.');
    }
    const safeNames = sanitizeSheetNames(sheets);
    const files: Record<string, Uint8Array> = {
        '[Content_Types].xml': strToU8(buildContentTypesXml(sheets.length)),
        '_rels/.rels': strToU8(buildRootRelsXml()),
        'xl/workbook.xml': strToU8(buildWorkbookXml(safeNames)),
        'xl/_rels/workbook.xml.rels': strToU8(buildWorkbookRelsXml(sheets.length)),
        'xl/styles.xml': strToU8(buildStylesXml()),
    };

    sheets.forEach((sheet, idx) => {
        files[`xl/worksheets/sheet${idx + 1}.xml`] = strToU8(buildWorksheetXml(sheet));
    });

    return zipSync(files, { level: 6 });
}
