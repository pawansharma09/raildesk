import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedDocument {
  fileName: string;
  text: string;
  pageCount: number;
  trimmed: boolean;
  originalLength: number;
}

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB browser safety limit

export async function extractDocumentText(
  file: File,
  maxChars: number = 25_000
): Promise<ExtractedDocument> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('This file is larger than 15 MB. Please upload a smaller PDF or TXT file.');
  }

  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
  const isTxt =
    file.type.startsWith('text/') || lowerName.endsWith('.txt') || lowerName.endsWith('.csv');

  if (!isPdf && !isTxt) {
    throw new Error('Please choose a PDF (.pdf) or Text (.txt) file.');
  }

  if (isTxt) {
    const raw = (await file.text()).replace(/\r\n/g, '\n').trim();
    if (!raw) {
      throw new Error('The selected text file appears to be empty.');
    }
    const trimmed = raw.length > maxChars;
    return {
      fileName: file.name,
      text: raw.slice(0, maxChars),
      pageCount: 1,
      trimmed,
      originalLength: raw.length,
    };
  }

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  let accumulatedChars = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings: string[] = [];

    for (const item of content.items) {
      if ('str' in item && typeof item.str === 'string') {
        strings.push(item.str);
        if ('hasEOL' in item && item.hasEOL) {
          strings.push('\n');
        } else {
          strings.push(' ');
        }
      }
    }

    const cleanedPage = strings
      .join('')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (cleanedPage) {
      const labeled = `[Page ${pageNum}]\n${cleanedPage}`;
      pageTexts.push(labeled);
      accumulatedChars += labeled.length;
    }

    if (accumulatedChars >= maxChars + 2000) {
      break;
    }
  }

  const combined = pageTexts.join('\n\n').trim();
  if (!combined) {
    throw new Error(
      'No readable text was found inside this PDF. If it is a scanned image PDF, please paste the circular text directly.'
    );
  }

  const trimmed = combined.length > maxChars || pageTexts.length < pdf.numPages;
  return {
    fileName: file.name,
    text: combined.slice(0, maxChars),
    pageCount: pdf.numPages,
    trimmed,
    originalLength: combined.length,
  };
}
