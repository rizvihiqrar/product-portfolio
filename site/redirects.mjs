// This site moved to https://iqrar-rizvi.github.io/. Writes one redirect page per old address into _site/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const NEW = 'https://iqrar-rizvi.github.io';
export const MAP = {
  'index.html': '/#product',
  'docs/about.html': '/#about',
  'docs/overview.html': '/#product',
  'case-studies/01-prioritizing-the-ideas-plan.html': '/product-management/organizing-ideas/',
  'case-studies/full/01-prioritizing-the-ideas-plan.html': '/product-management/organizing-ideas/full/',
  'case-studies/02-deciding-what-to-test-when-time-is-short.html': '/product-management/testing-decisions/',
  'case-studies/full/02-deciding-what-to-test-when-time-is-short.html': '/product-management/testing-decisions/full/',
  'case-studies/03-rejected-ticket-triage.html': '/product-management/triaging-tickets/',
  'case-studies/full/03-rejected-ticket-triage.html': '/product-management/triaging-tickets/full/',
  'case-studies/08-release-notes-to-a-change-brief.html': '/product-management/changes-to-release-notes/',
  'case-studies/full/08-release-notes-to-a-change-brief.html': '/product-management/changes-to-release-notes/full/',
  '404.html': '/#product',
};

export function page(url) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>This page has moved</title>
<link rel="canonical" href="${url}">
<script>location.replace('${url}' + ('${url}'.includes('#') ? '' : location.hash))</script>
<meta http-equiv="refresh" content="0; url=${url}">
</head>
<body>
<main><h1>This page has moved</h1><p><a href="${url}">Open the new page</a></p></main>
</body>
</html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '_site');
  fs.rmSync(out, { recursive: true, force: true });
  for (const [from, to] of Object.entries(MAP)) {
    fs.mkdirSync(path.dirname(path.join(out, from)), { recursive: true });
    fs.writeFileSync(path.join(out, from), page(NEW + to));
  }
  console.log(`wrote ${Object.keys(MAP).length} redirect pages`);
}
