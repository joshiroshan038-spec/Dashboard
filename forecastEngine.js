import { parseCSV } from './parseCSV.js';
import { parseExcel } from './parseExcel.js';
import { parseJSON } from './parseJSON.js';
import { parseXML } from './parseXML.js';

/**
 * ingestionRouter.js — single entry point for "any file the user drops".
 * Detects type by extension first, falls back to content sniffing
 * (handles mislabeled files, Google Sheets exports named .csv that are
 * actually tab-delimited, etc.)
 */
export async function ingestFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();

  const routes = {
    csv: parseCSV,
    tsv: parseCSV,
    txt: parseCSV,
    xlsx: parseExcel,
    xls: parseExcel,
    json: parseJSON,
    xml: parseXML,
  };

  const parser = routes[ext] || (await sniffByContent(file));
  if (!parser) throw new Error(`Unsupported file type: .${ext}. Supported: CSV, XLSX, XLS, JSON, XML.`);

  const result = await parser(file);

  if (!result.rows || result.rows.length === 0) {
    throw new Error('No rows found in this file — it may be empty or in an unexpected format.');
  }

  return {
    columns: result.columns,
    rows: result.rows,
    rowCount: result.rows.length,
    sourceFileMeta: {
      name: file.name,
      sizeBytes: file.size,
      type: ext,
      importedAt: new Date().toISOString(),
      extra: { sheetName: result.sheetName, allSheets: result.allSheets, recordTag: result.recordTag },
    },
  };
}

async function sniffByContent(file) {
  const head = (await file.slice(0, 512).text()).trim();
  if (head.startsWith('{') || head.startsWith('[')) return parseJSON;
  if (head.startsWith('<')) return parseXML;
  if (head.includes(',') || head.includes('\t')) return parseCSV;
  return null;
}
