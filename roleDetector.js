/**
 * parseXML.js — finds the most-repeated element tag (the "record" tag,
 * e.g. <row>, <item>, <employee>) and converts each occurrence + its
 * children into a flat row. Works for typical flat/semi-flat export XML
 * (e.g. Google Sheets/Excel XML export, generic ERP exports).
 */
export async function parseXML(file) {
  const text = await file.text();
  const doc = new DOMParser().parseFromString(text, 'application/xml');

  const errorNode = doc.querySelector('parsererror');
  if (errorNode) throw new Error('Invalid XML file.');

  const tagCounts = new Map();
  doc.querySelectorAll('*').forEach((el) => {
    tagCounts.set(el.tagName, (tagCounts.get(el.tagName) || 0) + 1);
  });

  let recordTag = null, maxCount = 1;
  for (const [tag, count] of tagCounts) {
    if (count > maxCount) { maxCount = count; recordTag = tag; }
  }
  if (!recordTag) throw new Error('Could not detect a repeating record element in this XML.');

  const records = [...doc.getElementsByTagName(recordTag)];
  const rows = records.map((el) => {
    const row = {};
    // attributes become columns too
    [...el.attributes].forEach((attr) => { row[`@${attr.name}`] = attr.value; });
    [...el.children].forEach((child) => {
      row[child.tagName] = child.textContent?.trim() ?? null;
    });
    if (Object.keys(row).length === 0 && el.textContent?.trim()) {
      row[recordTag] = el.textContent.trim();
    }
    return row;
  });

  const columnSet = new Set();
  rows.forEach((r) => Object.keys(r).forEach((k) => columnSet.add(k)));

  return { columns: [...columnSet], rows, recordTag };
}
