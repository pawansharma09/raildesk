export function formatOfficialDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

export function stripFormattingForOffice(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`{1,3}([^`]*)`{1,3}/g, '$1')
    .trim();
}

export async function copyToClipboard(text: string): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(clean);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const area = document.createElement('textarea');
    area.value = clean;
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    area.style.top = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function textToHtmlParagraphs(text: string): string {
  const clean = stripFormattingForOffice(text);
  return clean
    .split('\n')
    .map((line) => {
      if (!line.trim()) {
        return '<p style="margin:0 0 8pt 0;">&nbsp;</p>';
      }
      return `<p style="margin:0 0 6pt 0; line-height:1.45;">${escapeHtml(line)}</p>`;
    })
    .join('\n');
}

export function downloadAsWordDoc({
  title,
  filename,
  content,
  bilingual,
}: {
  title: string;
  filename: string;
  content: string;
  bilingual?: { englishText: string; hindiText: string } | null;
}): void {
  const safeBase =
    filename
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'RailDesk_Document';

  const bodyHtml = bilingual
    ? `<table style="width:100%; border-collapse:collapse; table-layout:fixed;" border="1" cellpadding="10" cellspacing="0">
        <thead>
          <tr style="background-color:#F1F5F9;">
            <th style="width:50%; text-align:left; font-size:11pt; color:#0F2A4A;">English Version</th>
            <th style="width:50%; text-align:left; font-size:11pt; color:#0F2A4A;">राजभाषा हिंदी (Official Hindi)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="vertical-align:top; font-size:11pt;">${textToHtmlParagraphs(bilingual.englishText)}</td>
            <td style="vertical-align:top; font-size:11pt; font-family:'Mangal','Noto Sans Devanagari',serif;">${textToHtmlParagraphs(bilingual.hindiText)}</td>
          </tr>
        </tbody>
      </table>`
    : textToHtmlParagraphs(content);

  const html = `\ufeff<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { margin: 2.2cm; }
    body {
      font-family: "Times New Roman", "Noto Sans Devanagari", Mangal, serif;
      font-size: 11.5pt;
      color: #111827;
      line-height: 1.45;
    }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

  const blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBase}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
