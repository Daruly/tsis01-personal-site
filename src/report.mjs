// Size budget report per page (NFR-06, backlog B-14).

import { BUDGET } from './config.mjs';

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/**
 * @param {Array} pages   rendered pages: { route, html, scripts }
 * @param {object} sizes  asset name -> bytes (css, favicon and each script)
 */
export function measure(pages, sizes) {
  return pages.map((page) => {
    const htmlBytes = Buffer.byteLength(page.html, 'utf8');
    const js = page.scripts.reduce((sum, name) => sum + sizes[name], 0);
    const images = sizes.favicon;
    const css = sizes.css;
    return {
      file: page.route.file,
      html: htmlBytes,
      css,
      js,
      images,
      total: htmlBytes + css + js + images,
      requests: 1 + 1 + page.scripts.length + 1,
    };
  });
}

export function overBudget(rows) {
  const out = [];
  for (const row of rows) {
    for (const key of ['html', 'css', 'js', 'images', 'total', 'requests']) {
      if (row[key] > BUDGET[key]) {
        const value = key === 'requests' ? row[key] : kb(row[key]);
        const limit = key === 'requests' ? BUDGET[key] : kb(BUDGET[key]);
        out.push(`${row.file}  ${key} ${value} > ${limit}`);
      }
    }
  }
  return out;
}

export function formatReport(rows) {
  const max = (key) => rows.reduce((best, row) => (row[key] > best[key] ? row : best), rows[0]);
  const biggest = max('html');
  const heaviest = max('total');
  const busiest = max('requests');
  return [
    `Sizes (uncompressed, per page; budget HTML ${kb(BUDGET.html)}, CSS ${kb(BUDGET.css)}, JS ${kb(BUDGET.js)}, total ${kb(BUDGET.total)}, ${BUDGET.requests} requests):`,
    `  largest HTML  ${kb(biggest.html)}  ${biggest.file}`,
    `  CSS           ${kb(biggest.css)}`,
    `  most JS       ${kb(max('js').js)}  ${max('js').file}`,
    `  largest total ${kb(heaviest.total)}  ${heaviest.file}`,
    `  most requests ${busiest.requests}  ${busiest.file}`,
  ].join('\n');
}
