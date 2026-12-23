import { CENTRAL_MESSAGE } from '../data/content';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerHtmlDownload(filename: string, html: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function wrapPrintableHtml(title: string, subtitle: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} — Vivina Reflections</title>
  <style>
    body {
      font-family: Georgia, "Times New Roman", serif;
      background: #FAF7F2;
      color: #2B2621;
      margin: 0;
      padding: 36px 20px;
      line-height: 1.7;
    }
    .page {
      max-width: 720px;
      margin: 0 auto;
      background: #FFFFFF;
      padding: 48px 42px;
      border: 1px solid #E6DDC9;
    }
    header {
      border-bottom: 1px solid #C9AF7A;
      padding-bottom: 24px;
      margin-bottom: 30px;
    }
    .brand {
      font-family: Arial, sans-serif;
      font-size: 11px;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #7D5D1E;
      font-weight: bold;
    }
    h1 {
      font-size: 32px;
      font-weight: normal;
      margin: 10px 0 8px;
      color: #1F4020;
      line-height: 1.2;
    }
    .subtitle {
      font-style: italic;
      color: #4A423A;
      margin: 0;
      font-size: 15px;
    }
    h2 {
      font-size: 21px;
      font-weight: normal;
      color: #1F4020;
      margin: 28px 0 8px;
      border-bottom: 1px solid #E6DDC9;
      padding-bottom: 6px;
    }
    p { margin: 8px 0; font-size: 15px; }
    .box {
      background: #FAF6EE;
      border: 1px solid #E6DDC9;
      padding: 16px 18px;
      margin: 14px 0;
      page-break-inside: avoid;
    }
    .label {
      font-family: Arial, sans-serif;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.14em;
      color: #7D5D1E;
      margin: 0 0 6px;
      font-weight: bold;
    }
    .lines div {
      height: 26px;
      border-bottom: 1px solid #D9CEB8;
    }
    .note-text {
      white-space: pre-wrap;
      font-size: 14px;
      color: #2B2621;
      margin-top: 8px;
    }
    footer {
      margin-top: 40px;
      padding-top: 16px;
      border-top: 1px solid #E6DDC9;
      font-family: Arial, sans-serif;
      font-size: 11px;
      color: #554B43;
      text-align: center;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .page { border: none; padding: 18px 0; }
    }
  </style>
</head>
<body>
  <article class="page">
    <header>
      <div class="brand">Vivina Reflections</div>
      <h1>${escapeHtml(title)}</h1>
      <p class="subtitle">${escapeHtml(subtitle)}</p>
    </header>
    ${bodyHtml}
    <footer>
      Vivina Reflections · ${escapeHtml(CENTRAL_MESSAGE)} · Open this file in any browser to print or save as PDF.
    </footer>
  </article>
</body>
</html>`;
}

export interface WorksheetSection {
  heading: string;
  guidance: string;
  prompts: string[];
  lineCount?: number;
}

export function downloadCompanionWorksheet(worksheet: {
  id: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  sections: WorksheetSection[];
}): void {
  const bodyHtml = worksheet.sections
    .map(
      (section) => `
      <section>
        <h2>${escapeHtml(section.heading)}</h2>
        <p>${escapeHtml(section.guidance)}</p>
        ${section.prompts
          .map(
            (prompt, idx) => `
          <div class="box">
            <p class="label">${String(idx + 1).padStart(2, '0')}. Reflection</p>
            <p>${escapeHtml(prompt)}</p>
            <div class="lines">
              ${'<div></div>'.repeat(section.lineCount ?? 4)}
            </div>
          </div>`
          )
          .join('')}
      </section>`
    )
    .join('');

  const safeSlug = worksheet.id.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  triggerHtmlDownload(
    `Vivina-Reflections-Worksheet-${safeSlug}.html`,
    wrapPrintableHtml(
      worksheet.title,
      `${worksheet.subtitle} (~${worksheet.estimatedMinutes} minutes)`,
      bodyHtml
    )
  );
}

export function downloadSevenDaysWorkbook(
  days: {
    day: number;
    title: string;
    focus: string;
    reflection: string;
    prompt: string;
    nextStep: string;
  }[],
  notes: Record<number, string> = {}
): void {
  const bodyHtml = days
    .map((d) => {
      const savedNote = (notes[d.day] || '').trim();
      return `
      <section style="page-break-inside: avoid; margin-bottom: 32px;">
        <h2>Day ${d.day}: ${escapeHtml(d.title)}</h2>
        <p><em>${escapeHtml(d.focus)}</em></p>
        <p>${escapeHtml(d.reflection)}</p>
        <div class="box">
          <p class="label">Reflection Prompt</p>
          <p>${escapeHtml(d.prompt)}</p>
          ${
            savedNote
              ? `<p class="note-text">${escapeHtml(savedNote)}</p>`
              : `<div class="lines"><div></div><div></div><div></div><div></div><div></div></div>`
          }
        </div>
        <p><strong>Small step for today:</strong> ${escapeHtml(d.nextStep)}</p>
      </section>`;
    })
    .join('');

  triggerHtmlDownload(
    'Vivina-Reflections-Seven-Days-of-Reflection.html',
    wrapPrintableHtml(
      'Seven Days of Reflection',
      'A quiet seven-day workbook to pause, reflect honestly, and take one steady step forward.',
      bodyHtml
    )
  );
}

export function downloadPrintableExerciseSheet(title: string, subtitle: string, prompts: string[]): void {
  const bodyHtml = prompts
    .map(
      (prompt, idx) => `
      <div class="box">
        <p class="label">Prompt ${String(idx + 1).padStart(2, '0')}</p>
        <p>${escapeHtml(prompt)}</p>
        <div class="lines"><div></div><div></div><div></div><div></div><div></div></div>
      </div>`
    )
    .join('');

  const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'exercise';
  triggerHtmlDownload(
    `Vivina-Reflections-${safeSlug}.html`,
    wrapPrintableHtml(title, subtitle, bodyHtml)
  );
}
