import { CENTRAL_MESSAGE, FREE_JOURNAL_SECTIONS } from '../data/content';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadFreeJournal(): void {
  const sectionsHtml = FREE_JOURNAL_SECTIONS.map(
    (section) => `
    <section class="section">
      <h2>${escapeHtml(section.heading)}</h2>
      <p class="intro">${escapeHtml(section.intro)}</p>
      ${section.prompts
        .map(
          (prompt, idx) => `
        <div class="prompt">
          <p class="prompt-label">${String(idx + 1).padStart(2, '0')}.</p>
          <p class="prompt-text">${escapeHtml(prompt)}</p>
          <div class="lines">
            <div></div><div></div><div></div><div></div>
          </div>
        </div>
      `
        )
        .join('')}
    </section>
  `
  ).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Vivina Reflections — Free Self-Reflection Journal</title>
  <style>
    body {
      font-family: Georgia, "Times New Roman", serif;
      background: #FAF7F2;
      color: #362F2A;
      margin: 0;
      padding: 40px 24px;
      line-height: 1.7;
    }
    .page {
      max-width: 720px;
      margin: 0 auto;
      background: #FFFFFF;
      padding: 56px 48px;
      border: 1px solid #E8E0D2;
    }
    header {
      text-align: center;
      border-bottom: 1px solid #E8E0D2;
      padding-bottom: 32px;
      margin-bottom: 36px;
    }
    .brand {
      font-size: 13px;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #596B55;
      font-family: Arial, sans-serif;
    }
    h1 {
      font-size: 38px;
      font-weight: normal;
      margin: 12px 0;
      color: #362F2A;
    }
    .subtitle {
      font-style: italic;
      color: #554B43;
      max-width: 480px;
      margin: 0 auto;
    }
    h2 {
      font-size: 24px;
      font-weight: normal;
      color: #596B55;
      margin: 36px 0 8px;
      border-bottom: 1px solid #E8E0D2;
      padding-bottom: 8px;
    }
    .intro {
      font-style: italic;
      color: #554B43;
      font-size: 15px;
      margin-bottom: 24px;
    }
    .prompt { margin-bottom: 28px; page-break-inside: avoid; }
    .prompt-label {
      font-family: Arial, sans-serif;
      font-size: 11px;
      letter-spacing: 0.14em;
      color: #A68A5B;
      margin: 0 0 4px;
    }
    .prompt-text { margin: 0 0 12px; font-size: 16px; }
    .lines div {
      height: 26px;
      border-bottom: 1px solid #DDD4C6;
    }
    footer {
      text-align: center;
      margin-top: 48px;
      padding-top: 20px;
      border-top: 1px solid #E8E0D2;
      font-size: 12px;
      color: #554B43;
      font-family: Arial, sans-serif;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .page { border: none; padding: 24px 0; }
    }
  </style>
</head>
<body>
  <article class="page">
    <header>
      <div class="brand">Vivina Reflections</div>
      <h1>The Free Self-Reflection Journal</h1>
      <p class="subtitle">${escapeHtml(CENTRAL_MESSAGE)}</p>
    </header>
    ${sectionsHtml}
    <footer>
      Vivina Reflections · Print this document or save it as a PDF for your private notebook.
    </footer>
  </article>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'Vivina-Reflections-Free-Self-Reflection-Journal.html';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
