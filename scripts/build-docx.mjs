// Собрать DOCX блока бизнес-анализа из Markdown-разделов.
// Вызывается из scripts/build-ba.py: node scripts/build-docx.mjs <input.json>
// input.json: { root, out, sections: [...], title: {...}, toc: [{text, level, page}] | null }

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { marked } from "marked";
import {
  AlignmentType, BorderStyle, Document, ExternalHyperlink, FootnoteReferenceRun, Header, HeadingLevel, ImageRun,
  LevelFormat, Packer, PageNumber, PageOrientation, Paragraph, ShadingType, Table, TableCell, TableLayoutType,
  TableOfContents, TableRow, TabStopType, TextRun, WidthType,
} from "docx";

const input = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const ROOT = input.root; // корень репозитория: картинки и кэш диаграмм
const DIR = input.dir; // папка разделов этого языка
const L = input.labels; // служебные надписи языка
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Подпись — только «Table 2.4. Название» / «Image A.1.2. Название»: номер с точкой. Абзац текста,
// который начинается со слов «Table 2.4 lists…», подписью не считается.
const CAPTION = new RegExp(`^(${esc(L.table)}|${esc(L.figure)}) [A-ZА-Я]?\\.?[\\d.]*\\d\\. `);
const TABLE_CAPTION = new RegExp(`^${esc(L.table)} `);
const APPENDIX = new RegExp(`^${esc(L.appendix)} (\\d+)\\. (.+)$`);
// «Табл. 1.2. Название» → [«Табл. 1.2», «Название»].
const TABLE_SPLIT = new RegExp(`^(${esc(L.table)} [A-ZА-Я]?\\.?[\\d.]*\\d)\\. (.+)$`);

// A4, поля по правилам ЕГУ: слева 25 мм, справа 10 мм, сверху и снизу 20 мм.
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { top: 1134, right: 567, bottom: 1134, left: 1417 };
const TEXT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right; // 9922 DXA
const LAND_TEXT_WIDTH = PAGE.height - MARGIN.left - MARGIN.right; // 14854 DXA на альбомной странице
const INDENT = 709; // абзацный отступ 1,25 см
const CAPTION_SIZE = 22; // подписи к таблицам и рисункам — 11 pt
const FONT = "Times New Roman";
const BODY_SIZE = 24; // 12 pt
const TABLE_SIZE = 20; // 10 pt
const MAX_IMG_W = 640; // ≈ 17 см при 96 dpi
const MAX_IMG_H = 800; // ≈ 21 см
// Цвет ссылок: в записке для печати — чёрный (input.linkColor), в блоке BA — зелёный, как на сайте.
const LINK_COLOR = input.linkColor || "0F5C55";

const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// --- Сноски (Chicago, 16-е изд.) ---------------------------------------------
// [@key; @key] в тексте → сноска внизу страницы: первая ссылка на источник полная,
// повторная — краткая, подряд та же в одном абзаце — «Ibid.» (Правила ЕГУ, п. 3).

const REFS = Object.fromEntries(input.refs.map((r) => [r.key, r]));
const seenRefs = new Set();
const footnotes = {};
let footnoteCount = 0;
let lastKeys = "";

function chicagoJoin(parts) {
  const clean = parts.map((x) => {
    x = x.replace(/\.+$/, "");
    return x.endsWith(".”") ? x.slice(0, -2) + "”" : x;
  });
  const text = clean.join("; ");
  // Заглавие на «?» или «!» уже закончено: точку после него не ставят («What Is Bicep?”»).
  if (/[?!]”?$/.test(text)) return text;
  return text.endsWith("”") ? text.slice(0, -1) + ".”" : text + ".";
}

// По Chicago номер сноски стоит после знака препинания («…in 2025,¹ and»); в русском тексте — перед ним.
const NOTE_AFTER_PUNCT = /^en/.test(L.lang || "");

function noteRuns(text) {
  // *курсив* внутри библиографического описания; сноски — Times New Roman 10 pt.
  return text.split(/(\*[^*]+\*)/).filter(Boolean).map((x) =>
    x.startsWith("*") ? new TextRun({ text: x.slice(1, -1), italics: true, size: 20 }) : new TextRun({ text: x, size: 20 }));
}

function withCitations(markdown) {
  // Абзацы разделяются пустой строкой: «Ibid.» допустимо только внутри одного абзаца.
  return markdown.split(/\n\n/).map((block) => {
    lastKeys = "";
    return block.replace(/[ \u00a0]*\[@([^\]]+)\]([.,;:!?]?)/g, (_, list, punct) => {
      const keys = list.split(";").map((k) => k.trim().replace(/^@/, ""));
      let text;
      if (keys.length === 1 && keys.join(";") === lastKeys) {
        text = "Ibid.";
      } else {
        text = chicagoJoin(keys.map((k) => {
          if (!REFS[k]) throw new Error(`Нет источника ${k} в references.json`);
          const part = seenRefs.has(k) ? REFS[k].short : REFS[k].note;
          seenRefs.add(k);
          return part;
        }));
      }
      lastKeys = keys.join(";");
      const id = ++footnoteCount;
      footnotes[id] = { children: [new Paragraph({ spacing: { after: 0, line: 240 }, alignment: AlignmentType.LEFT, children: noteRuns(" " + text) })] };
      return NOTE_AFTER_PUNCT ? `${punct}⁅${id}⁆` : `⁅${id}⁆${punct}`;
    });
  }).join("\n\n");
}

// Типографика английского текста, как в сносках и списке источников: “кавычки” и ’апостроф; неразрывный
// пробел между числом и единицей («6 GB», «80 × 80 cm») и после «Table», «Image», «section» перед номером,
// чтобы строка не рвалась посередине. Код (`…`) и диаграммы не трогаются.
const TYPO = /^en/.test(L.lang || "");
function typo(text) {
  if (!TYPO) return text;
  return text
    .replace(/(^|[\s(\[—–])"(?=\S)/g, "$1“").replace(/"/g, "”")
    .replace(/(\w)'(\w)/g, "$1’$2").replace(/(^|[\s(\[—–])'(?=\S)/g, "$1‘").replace(/'/g, "’")
    .replace(/(\d) (GB|MB|KB|ms|s|%|cm|mm|m|min|h|px|fps|Mbit\/s)(?=[\s.,;:)]|$)/g, "$1 $2")
    .replace(/\b(Images?|Tables?|Appendix|sections?|WCAG|glTF|BABOK|PostgreSQL|OpenAPI|iPhone|version) (?=\d)/g, "$1 ")
    .replace(/([≤≥~×]) (?=\d)/g, "$1 ");
}

// В Times New Roman нет ✓, ✕ и ⋯: LibreOffice берёт их из разных запасных шрифтов, и в таблице галочка
// выходит похожей на «√». Эти знаки набираются одним шрифтом, который есть у LibreOffice, — DejaVu Sans.
const SYMBOL = /([✓✕⋯])/;
function symbolRuns(text, style) {
  return text.split(SYMBOL).filter(Boolean).map((x) =>
    new TextRun(SYMBOL.test(x) ? { ...style, text: x, font: "DejaVu Sans" } : { ...style, text: x }));
}

function textRuns(text, style) {
  return text.split(/(⁅\d+⁆)/).filter(Boolean).flatMap((x) => {
    const m = x.match(/^⁅(\d+)⁆$/);
    return m ? [new FootnoteReferenceRun(Number(m[1]))] : symbolRuns(typo(x), style);
  });
}

// --- Inline ------------------------------------------------------------------

function inline(tokens, style = {}) {
  const runs = [];
  for (const t of tokens || []) {
    switch (t.type) {
      case "strong":
        runs.push(...inline(t.tokens, { ...style, bold: true }));
        break;
      case "em":
        runs.push(...inline(t.tokens, { ...style, italics: true }));
        break;
      case "codespan":
        // Код в тексте — на 1 пт меньше основного; в таблицах и подписях — их кеглем: не меньше 10 пт (Правила ЕГУ, п. 2.1).
        runs.push(new TextRun({ ...style, text: decode(t.text), font: "Courier New", size: style.size || BODY_SIZE - 2 }));
        break;
      case "link":
        runs.push(new ExternalHyperlink({
          link: t.href,
          children: inline(t.tokens, { ...style, color: LINK_COLOR }).map((r) => r),
        }));
        break;
      case "br":
        runs.push(new TextRun({ ...style, break: 1 }));
        break;
      case "text":
        if (t.tokens && t.tokens.length) runs.push(...inline(t.tokens, style));
        else runs.push(...textRuns(decode(t.text), style));
        break;
      case "escape":
        runs.push(new TextRun({ ...style, text: typo(decode(t.text)) }));
        break;
      case "image":
        break;
      default:
        if (t.text) runs.push(new TextRun({ ...style, text: decode(t.text) }));
    }
  }
  return runs;
}

const plain = (tokens) =>
  (tokens || []).map((t) => (t.tokens ? plain(t.tokens) : decode(t.text || ""))).join("");

// --- Изображения -----------------------------------------------------------

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function imageParagraphs(file, caption, maxW = MAX_IMG_W, maxH = MAX_IMG_H) {
  const { w, h } = pngSize(file);
  let width = maxW;
  let height = Math.round((h * width) / w);
  if (height > maxH) {
    height = maxH;
    width = Math.round((w * height) / h);
  }
  const out = [new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext: Boolean(caption),
    spacing: { before: 120, after: caption ? 60 : 160, line: 240 },
    children: [new ImageRun({ type: "png", data: fs.readFileSync(file), transformation: { width, height } })],
  })];
  if (caption) {
    out.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240, line: 240 },
      children: [new TextRun({ text: typo(caption), size: CAPTION_SIZE })],
    }));
  }
  return out;
}

function diagramFile(code) {
  const hash = crypto.createHash("sha1").update(code + "\n", "utf8").digest("hex").slice(0, 12);
  const file = path.join(ROOT, ".build", `diagram-${hash}.png`);
  if (!fs.existsSync(file)) throw new Error(`Нет отрисованной диаграммы ${file}`);
  return file;
}

// --- Таблицы -----------------------------------------------------------------

function columnWidths(header, rows, textWidth = TEXT_WIDTH) {
  const n = header.length;
  const CHAR = 125; // ширина символа 10 pt (полужирный в заголовке) в DXA с запасом
  const cols = [...Array(n)].map((_, i) => {
    const texts = [header[i], ...rows.map((r) => r[i])].map((c) => plain(c.tokens));
    const lens = texts.map((s) => s.length);
    const word = Math.max(...texts.flatMap((s) => s.split(/\s+/).map((w) => w.length)));
    return {
      max: Math.max(...lens),
      mean: lens.reduce((a, b) => a + b, 0) / lens.length,
      min: Math.min(2600, Math.round((word + 3) * CHAR)),
    };
  });
  // Короткие столбцы (ID, оценки, приоритет) — по самому длинному значению.
  const base = cols.map((c) => (c.max <= 14 ? Math.max(c.min, (c.max + 3) * CHAR) : c.min));
  const free = Math.max(0, textWidth - base.reduce((a, b) => a + b, 0));
  const weights = cols.map((c) => (c.max <= 14 ? 0 : Math.pow(Math.max(c.mean, 8), 0.75)));
  const wsum = weights.reduce((a, b) => a + b, 0) || 1;
  let widths = base.map((b, i) => b + Math.round((free * weights[i]) / wsum));
  const total = widths.reduce((a, b) => a + b, 0);
  if (total !== textWidth) widths = widths.map((w) => Math.floor((w * textWidth) / total));
  widths[widths.length - 1] += textWidth - widths.reduce((a, b) => a + b, 0);
  return widths;
}

const border = { style: BorderStyle.SINGLE, size: 4, color: "808080" };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(tokens, width, headerRow) {
  const keepNext = headerRow;
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    shading: headerRow ? { type: ShadingType.CLEAR, color: "auto", fill: "EDEDED" } : undefined,
    children: [new Paragraph({
      keepNext,
      spacing: { before: 0, after: 0, line: 240 },
      children: inline(tokens, { size: TABLE_SIZE, bold: headerRow || undefined }),
    })],
  });
}

function table(t, textWidth = TEXT_WIDTH) {
  const widths = columnWidths(t.header, t.rows, textWidth);
  const rows = [
    new TableRow({ tableHeader: true, cantSplit: true, children: t.header.map((c, i) => cell(c.tokens, widths[i], true)) }),
    ...t.rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c.tokens, widths[i], false)) })),
  ];
  return [
    new Table({ width: { size: textWidth, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED, rows }),
    new Paragraph({ spacing: { before: 0, after: 120, line: 240 }, children: [] }),
  ];
}

// --- Блоки -------------------------------------------------------------------

let listInstance = 0;
const HEADINGS = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3, 4: HeadingLevel.HEADING_4 };

// Правила ЕГУ, п. 2.1: заголовки структурных частей и разделов — «на одну строку ниже, чем начинается
// поле листа». Интервал «перед» у первого абзаца страницы LibreOffice не показывает, поэтому эту строку
// даёт пустой абзац; он же начинает новый лист.
function pageTopLine(newPage = true, after = 0) {
  return new Paragraph({ pageBreakBefore: newPage, spacing: { before: 0, after, line: 360 }, children: [] });
}

function list(t, level = 0) {
  const out = [];
  const instance = ++listInstance;
  for (const item of t.items) {
    for (const sub of item.tokens) {
      if (sub.type === "list") {
        out.push(...list(sub, level + 1));
        continue;
      }
      const tokens = sub.type === "text" || sub.type === "paragraph" ? sub.tokens || [{ type: "text", text: sub.text }] : [];
      out.push(new Paragraph({
        numbering: { reference: t.ordered ? "numbers" : "bullets", level, instance: t.ordered ? instance : undefined },
        alignment: /https?:\/\//.test(sub.raw || "") ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
        spacing: { after: 60 },
        children: inline(tokens),
      }));
    }
  }
  return out;
}

function blocks(tokens, opts = {}) {
  let firstHeading = true;
  // После <!-- bibliography --> абзацы — записи списка источников: без номеров, с висячим отступом
  // 1,25 см (Рекомендации 2026/27, прил. 5).
  let bibliography = false;
  const out = [];
  const nextBlock = (i) => tokens.slice(i + 1).find((x) => x.type !== "space");
  for (const [i, t] of tokens.entries()) {
    switch (t.type) {
      case "heading": {
        // Приложение по правилам ЕГУ: «ПРИЛОЖЕНИЕ N» в правом верхнем углу, под ним содержательный заголовок.
        const appendix = t.depth === 1 && plain(t.tokens).match(APPENDIX);
        if (appendix) {
          out.push(new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.RIGHT,
            pageBreakBefore: !(opts.noBreakFirst && firstHeading),
            spacing: { before: 0, after: 120 },
            children: [new TextRun({ text: `${L.appendixUpper} ${appendix[1]}` })],
          }));
          out.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { before: 120, after: 360 },
            children: [new TextRun({ text: appendix[2], bold: true })],
          }));
          firstHeading = false;
          break;
        }
        let headingText = plain(t.tokens);
        if (t.depth === 2) {
          const num = headingText.match(/^(\d+\.\d+)\. /);
          sectionNo = num ? num[1] : null;
          pointNo = 0;
        } else if (t.depth === 3 && sectionNo) {
          headingText = `${sectionNo}.${++pointNo}. ${headingText}`;
        }
        // Заголовок раздела или структурной части начинает лист и стоит на строку ниже верхнего поля.
        if (t.depth === 1) out.push(pageTopLine(!(opts.noBreakFirst && firstHeading)));
        out.push(new Paragraph({
          heading: HEADINGS[t.depth] || HeadingLevel.HEADING_4,
          spacing: t.depth === 1 ? { before: 0, after: 360, line: 360 } : undefined,
          // Заголовки разделов и структурных частей — прописными (правила ЕГУ).
          children: t.depth === 1 ? [new TextRun({ text: headingText.toUpperCase() })]
            : t.depth === 3 && sectionNo ? [new TextRun({ text: headingText })] : inline(t.tokens),
        }));
        firstHeading = false;
        break;
      }
      case "html":
        if (/<!--\s*bibliography\s*-->/.test(t.raw)) bibliography = true;
        break;
      case "paragraph": {
        if (bibliography) {
          out.push(new Paragraph({
            alignment: AlignmentType.LEFT,
            indent: { left: INDENT, hanging: INDENT },
            // Интервал 1,5, как во всём тексте (Правила ЕГУ, п. 2.1); одинарный — только у сносок.
            spacing: { after: 120, line: 360 },
            children: inline(t.tokens),
          }));
          break;
        }
        const img = t.tokens.length === 1 && t.tokens[0].type === "image" ? t.tokens[0] : null;
        if (img) {
          const file = path.join(ROOT, decodeURI(img.href));
          // ![Подпись](файл "75%") — рисунок меньше обычного: крупная схема не должна занимать лишнюю страницу.
          const share = /^\d+%$/.test(img.title || "") ? Number(img.title.slice(0, -1)) / 100 : 1;
          out.push(...imageParagraphs(file, decode(img.text),
            Math.round((opts.maxW || MAX_IMG_W) * share), Math.round((opts.maxH || MAX_IMG_H) * share)));
        } else if (CAPTION.test(t.text) || (nextBlock(i)?.type === "table" && !/[.:]$/.test(t.text.trim()))) {
          // Подпись: заголовок таблицы — над таблицей, «Рис.» — под рисунком.
          const above = !t.text.startsWith(L.figure + " ");
          const tableCaption = plain(t.tokens).match(TABLE_SPLIT);
          if (tableCaption) {
            out.push(new Paragraph({
              alignment: AlignmentType.RIGHT,
              keepNext: true,
              spacing: { before: 120, after: 0, line: 240 },
              children: [new TextRun({ text: tableCaption[1], size: CAPTION_SIZE })],
            }));
            out.push(new Paragraph({
              alignment: AlignmentType.CENTER,
              keepNext: true,
              spacing: { before: 0, after: 60, line: 240 },
              children: [new TextRun({ text: typo(tableCaption[2]), size: CAPTION_SIZE })],
            }));
          } else {
            out.push(new Paragraph({
              alignment: AlignmentType.CENTER,
              keepNext: above,
              spacing: { before: above ? 120 : 0, after: above ? 60 : 240, line: 240 },
              children: inline(t.tokens, { size: CAPTION_SIZE }),
            }));
          }
        } else {
          // Фраза со ссылкой на таблицу не отрывается от её подписи.
          const beforeCaption = nextBlock(i)?.type === "paragraph" && TABLE_CAPTION.test(nextBlock(i).text);
          // Записи списка литературы с длинными ссылками — по левому краю, без растянутых пробелов.
          const reference = /^\[\d+\]/.test(plain(t.tokens));
          out.push(new Paragraph({
            alignment: reference ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
            indent: { firstLine: INDENT },
            keepNext: beforeCaption,
            children: inline(t.tokens),
          }));
        }
        break;
      }
      case "list":
        out.push(...list(t));
        break;
      case "table":
        out.push(...table(t, opts.textWidth));
        break;
      case "code":
        if (t.lang === "mermaid") out.push(...imageParagraphs(diagramFile(t.text), null, opts.maxW, opts.maxH));
        else
          for (const line of t.text.split("\n"))
            out.push(new Paragraph({ spacing: { after: 0, line: 240 }, children: [new TextRun({ text: line, font: "Courier New", size: 18 })] }));
        break;
      case "blockquote":
        out.push(new Paragraph({ indent: { left: 567 }, children: inline(t.tokens.flatMap((x) => x.tokens || []), { italics: true }) }));
        break;
      default:
        break;
    }
  }
  return out;
}

// --- Титул и оглавление ------------------------------------------------------

function titlePage(lines) {
  const align = { center: AlignmentType.CENTER, right: AlignmentType.RIGHT };
  return lines.map(([text, bold, where, after]) => new Paragraph({
    alignment: align[where],
    spacing: { before: 0, after, line: 360 },
    children: [new TextRun({ text, bold })],
  }));
}

// Аннотация по правилам ЕГУ (прил. 3): имя автора, название, ключевые слова курсивом, текст.
// Отдельная страница после титула, в содержание не входит.
function annotationBlock(a, opts = {}) {
  if (!a) return [];
  const blocks = [];
  a.forEach((one, k) => {
    const center = (text, opts = {}) => new Paragraph({
      alignment: AlignmentType.CENTER,
      pageBreakBefore: opts.page,
      spacing: { before: opts.before || 0, after: opts.after ?? 120 },
      children: [new TextRun({ text, bold: opts.bold })],
    });
    // Аннотация открывает раздел документа после титула и декларации, он и так начинается с новой
    // страницы; резюме — с нового листа.
    blocks.push(pageTopLine(!(opts.firstOnNewSection && k === 0)));
    blocks.push(center(one.heading, { bold: true, after: 360 }));
    blocks.push(center(one.author, { after: 120 }));
    blocks.push(center(one.title, { bold: true, after: 360 }));
    blocks.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 240 },
      children: [new TextRun({ text: one.keywordsLabel + ": " }), new TextRun({ text: one.keywords, italics: true })],
    }));
    for (const para of one.text) {
      blocks.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { firstLine: INDENT }, children: [new TextRun({ text: para })] }));
    }
  });
  return blocks;
}

// Декларация внутри записки — сразу после титула (Правила ЕГУ, прил. 6; Рекомендации 2026/27, п. 3.2).
// Текст — дословно по шаблону; без поля input.declaration блок не выводится.
function declarationBlock(d) {
  if (!d) return [];
  const p = (text, opts = {}) => new Paragraph({
    alignment: opts.align || AlignmentType.CENTER,
    pageBreakBefore: opts.page,
    spacing: { before: opts.before || 0, after: opts.after ?? 120, line: 360 },
    indent: opts.indent ? { firstLine: INDENT } : undefined,
    children: [new TextRun({ text, bold: opts.bold })],
  });
  return [
    pageTopLine(true, 240),
    p(d.heading, { bold: true, after: 600 }),
    p(d.author, { after: 0 }),
    p(d.authorLabel, { after: 360 }),
    p(d.title, { after: 0 }),
    p(d.titleLabel, { after: 600 }),
    p(d.body, { align: AlignmentType.JUSTIFIED, indent: true, after: 1200 }),
    p("____________________", { after: 0 }),
    p(d.sign),
  ];
}

function tocBlock() {
  const heading = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 360 },
    children: [new TextRun({ text: L.toc, bold: true })],
  });
  return [pageTopLine(), heading, new TableOfContents("Содержание", { hyperlink: true, headingStyleRange: "1-2" })];
}

// --- Документ ----------------------------------------------------------------

// Альбомная страница: текст 25 × 17 см.
const LAND_W = Math.floor(((PAGE.height - MARGIN.left - MARGIN.right) / 1440) * 96);
const LAND_H = Math.floor(((PAGE.width - MARGIN.top - MARGIN.bottom) / 1440) * 96) - 160;
// Лист с одной диаграммой: высота текста 971 px (книжный) и 642 px (альбомный) минус подпись.
const DIAGRAM_H = 900;
const LAND_DIAGRAM_H = Math.floor(((PAGE.width - MARGIN.top - MARGIN.bottom) / 1440) * 96) - 70;

// Номер страницы — в правом верхнем углу; на титульном листе не ставится.
const emptyHeader = () => new Header({ children: [new Paragraph({ children: [] })] });
const headers = {
  first: emptyHeader(),
  default: new Header({ children: [new Paragraph({
    alignment: AlignmentType.RIGHT,
    children: [new TextRun({ children: [PageNumber.CURRENT] })],
  })] }),
};
const sections = [];
// С какого номера продолжить нумерацию в следующем разделе документа (после декларации — с 2).
let pendingStart;
// extra.noNumbers — раздел без номеров страниц (титул и декларация).
function pushSection(children, landscape = false, extra = {}) {
  if (!children.length) return;
  const startAt = extra.noNumbers ? undefined : pendingStart;
  if (!extra.noNumbers) pendingStart = undefined;
  sections.push({
    properties: {
      titlePage: sections.length === 0 && !extra.noNumbers,
      page: {
        size: landscape ? { ...PAGE, orientation: PageOrientation.LANDSCAPE } : PAGE,
        margin: { ...MARGIN, header: 567, footer: 567 },
        ...(startAt ? { pageNumbers: { start: startAt } } : {}),
      },
    },
    headers: extra.noNumbers ? { default: emptyHeader(), first: emptyHeader() } : headers,
    children,
  });
}

let sectionNo = null;
let pointNo = 0;
let current;
if (input.declaration) {
  // Титул — страница 1 без номера. Декларация стоит сразу после титула (Рекомендации 2026/27, п. 3.2),
  // но в нумерацию не входит и номера не имеет (Правила ЕГУ, п. 2.2): аннотация — страница 2.
  pushSection([...titlePage(input.titleLines), ...declarationBlock(input.declaration)], false, { noNumbers: true });
  pendingStart = 2;
  current = [...annotationBlock(input.annotation, { firstOnNewSection: true }), ...tocBlock()];
} else {
  current = [...titlePage(input.titleLines), ...annotationBlock(input.annotation), ...tocBlock()];
}
let startsSection = false;
for (const file of input.sections) {
  const tokens = marked.lexer(withCitations(fs.readFileSync(path.join(DIR, file), "utf8")));
  const hasDiagrams = tokens.some((x) => x.type === "code" && x.lang === "mermaid");
  if (!hasDiagrams) {
    // Широкие таблицы между <!-- landscape --> и <!-- /landscape --> — на альбомной странице.
    let segment = [];
    let wide = false;
    const flush = () => {
      if (!segment.length) return;
      if (wide) {
        pushSection(current, false);
        // Альбомный раздел и так начинается с нового листа: заголовок приложения внутри него — без разрыва.
        pushSection(blocks(segment, { textWidth: LAND_TEXT_WIDTH, maxW: LAND_W, maxH: LAND_H, noBreakFirst: true }), true);
        current = [];
      } else {
        current.push(...blocks(segment, { noBreakFirst: startsSection }));
        startsSection = false;
      }
      segment = [];
    };
    for (const tk of tokens) {
      if (tk.type === "html" && /<!--\s*\/?landscape\s*-->/.test(tk.raw)) {
        flush();
        wide = !/\/landscape/.test(tk.raw);
        continue;
      }
      segment.push(tk);
    }
    flush();
    continue;
  }
  // Приложение с диаграммами: каждая диаграмма на своей странице, широкие — в альбомной ориентации.
  // Группа = текст перед диаграммой, сама диаграмма и подпись под ней.
  const groups = [[]];
  for (const tk of tokens) {
    if (tk.type === "code" && tk.lang === "mermaid" && groups[groups.length - 1].some((x) => x.type === "code")) groups.push([]);
    groups[groups.length - 1].push(tk);
  }
  groups.unshift([]);
  // Заголовок приложения — на одной странице с первой диаграммой.
  if (groups.length > 1) groups[1] = [...groups[0], ...groups[1]];
  else current.push(...blocks(groups[0], { noBreakFirst: startsSection }));
  for (const group of groups.slice(1)) {
    const code = group.find((x) => x.type === "code" && x.lang === "mermaid");
    const size = code ? pngSize(diagramFile(code.text)) : { w: 1, h: 1 };
    // Место под заголовок приложения и абзацы пояснения: строка текста ≈ 24 px, с запасом — 28.
    // Диаграмма занимает остальной лист: чем она крупнее, тем читаемее надписи в печати.
    // В строке книжного листа ≈ 85 знаков, альбомного ≈ 135. Подпись под диаграммой здесь не считается:
    // место под неё уже вычтено в DIAGRAM_H и LAND_DIAGRAM_H.
    const lines = (perLine) => group
      .filter((x) => x.type === "heading" || (x.type === "paragraph" && !CAPTION.test(x.text || "")))
      .reduce((n, x) => n + (x.type === "heading" ? 3 : Math.ceil((x.text || "").length / perLine) + 1), 0);
    const portrait = { maxW: MAX_IMG_W, maxH: DIAGRAM_H - lines(85) * 28 };
    const wide = { maxW: LAND_W, maxH: LAND_DIAGRAM_H - lines(135) * 24 };
    // Ориентация — та, на которой диаграмма выходит крупнее.
    const scale = (b) => Math.min(b.maxW / size.w, b.maxH / size.h);
    const landscape = scale(wide) > scale(portrait);
    const box = landscape ? wide : portrait;
    if (current.length) {
      pushSection(current, false);
      current = [];
    }
    pushSection(blocks(group, { ...box, noBreakFirst: true }), landscape);
  }
  startsSection = true;
}
pushSection(current, false);

const doc = new Document({
  footnotes,
  creator: input.author,
  title: input.docTitle,
  styles: {
    // Заголовки — через стили по умолчанию: библиотека тогда не добавляет свои синие Heading 1–4, и
    // Word не видит двух стилей с одним именем (в PDF из LibreOffice разницы нет, в Word — была бы).
    default: {
      document: { run: { font: FONT, size: BODY_SIZE }, paragraph: { spacing: { after: 120, line: 360 } } },
      heading1: {
        run: { font: FONT, size: BODY_SIZE, bold: true, color: "000000" },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 240, after: 360, line: 360 }, keepNext: true, outlineLevel: 0 },
      },
      heading2: {
        run: { font: FONT, size: BODY_SIZE, bold: true, color: "000000" },
        paragraph: { indent: { firstLine: INDENT }, spacing: { before: 360, after: 240, line: 360 }, keepNext: true, outlineLevel: 1 },
      },
      heading3: {
        run: { font: FONT, size: BODY_SIZE, bold: true, color: "000000" },
        paragraph: { indent: { firstLine: INDENT }, spacing: { before: 240, after: 120, line: 360 }, keepNext: true, outlineLevel: 2 },
      },
      heading4: {
        run: { font: FONT, size: BODY_SIZE, bold: true, italics: true, color: "000000" },
        paragraph: { indent: { firstLine: INDENT }, spacing: { before: 200, after: 80, line: 360 }, keepNext: true, outlineLevel: 3 },
      },
    },
    paragraphStyles: [
      // Содержание — с интервалом 1,5, как основной текст (Правила ЕГУ, п. 2.1).
      { id: "TOC1", name: "toc 1", basedOn: "Normal", next: "Normal",
        run: { font: FONT, size: BODY_SIZE },
        paragraph: { spacing: { before: 0, after: 0, line: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH, leader: "dot" }] } },
      { id: "TOC2", name: "toc 2", basedOn: "Normal", next: "Normal",
        run: { font: FONT, size: 24 },
        paragraph: { spacing: { before: 0, after: 0, line: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH, leader: "dot" }] } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [0, 1, 2].map((level) => ({
        level, format: LevelFormat.BULLET, text: level === 1 ? "–" : "•", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 567 * (level + 1), hanging: 283 } } },
      })) },
      { reference: "numbers", levels: [0, 1, 2].map((level) => ({
        level, format: LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 567 * (level + 1), hanging: 397 } } },
      })) },
    ],
  },
  sections,
});

fs.writeFileSync(input.out, await Packer.toBuffer(doc));
console.log("docx-js:", path.basename(input.out));
