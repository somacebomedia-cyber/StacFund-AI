// services/docx/planDocx.ts
/**
 * StacFund — Business plan → Word (.docx) builder
 * ================================================
 * Converts the typed PlanDocument into a real, fully editable Word document:
 * true Heading 1/2 styles (Word's navigation pane works), a live Table of
 * Contents field, repeating table headers, page-of-total footers, and the
 * brand logo on the cover. Text-first and sober, matching the PDF edition.
 *
 * Charts export as data tables — a Word document is for editing, and an
 * embedded chart image would not be editable or consistent with the
 * text-first design contract.
 */
import {
  AlignmentType,
  Document,
  HeadingLevel,
  PageBreak,
  Packer,
  Paragraph,
  Table,
  TextRun,
  TableOfContents,
} from 'docx';
import type { PlanBlock, PlanDocument } from '../businessPlan/planSchema';
import {
  A4_PAGE,
  BODY_FONT,
  BODY_SIZE,
  DocxBrand,
  HEAD_FONT,
  bodyParagraph,
  brandImageRun,
  bulletParagraph,
  calloutTable,
  chartFallback,
  contentHeader,
  dataTable,
  emptyHeaderFooter,
  hex6,
  kvTable,
  minorHeading,
  pageFooter,
  smallItalic,
  spacerParagraph,
  statsTable,
  swotTable,
  twoColTable,
} from './docxShared';

const DEFAULT_ACCENT = '1F3A5F';
const INK = '2A2F36';
const INK_SOFT = '6B7280';

/** Renders one content block into DOCX children. */
function blockChildren(b: PlanBlock, accent: string): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  switch (b.type) {
    case 'paragraph':
      if (b.text) out.push(bodyParagraph(b.text));
      break;
    case 'heading':
      if (b.text) out.push(minorHeading(b.text, accent));
      break;
    case 'bullets':
      if (b.title) out.push(minorHeading(b.title, accent));
      (b.items || []).forEach((i) => out.push(bulletParagraph(i)));
      break;
    case 'sources':
      (b.items || []).forEach((i) => out.push(smallItalic(i)));
      out.push(spacerParagraph(60));
      break;
    case 'twoCol':
      if (b.left || b.right) {
        out.push(
          twoColTable(
            b.left || { title: '', items: [] },
            b.right || { title: '', items: [] },
            accent
          )
        );
        out.push(spacerParagraph(120));
      }
      break;
    case 'stats':
      if (b.stats?.length) {
        out.push(statsTable(b.stats.slice(0, 4), accent));
        out.push(spacerParagraph(120));
      }
      break;
    case 'table':
      if (b.table?.columns?.length && b.table.rows?.length) {
        if (b.table.caption) out.push(smallItalic(b.table.caption));
        out.push(dataTable(b.table.columns, b.table.rows, accent, { firstColBold: true }));
        out.push(spacerParagraph(120));
      }
      break;
    case 'swot':
      if (b.swot) {
        out.push(swotTable(b.swot, accent));
        out.push(spacerParagraph(120));
      }
      break;
    case 'kv':
      if (b.kv?.rows?.length) {
        if (b.kv.title) out.push(minorHeading(b.kv.title, accent));
        out.push(kvTable(b.kv.rows, accent));
        out.push(spacerParagraph(120));
      }
      break;
    case 'chart':
      out.push(...chartFallback(b.chart, accent));
      break;
    case 'callout':
      if (b.text) {
        out.push(calloutTable(b.text, accent));
        out.push(spacerParagraph(120));
      }
      break;
  }
  return out;
}

/** Cover page children. */
function coverChildren(plan: PlanDocument, brand: DocxBrand | undefined, accent: string): (Paragraph | Table)[] {
  const meta = plan.meta;
  const out: (Paragraph | Table)[] = [];

  const logo = brandImageRun(brand, 150, 72);
  if (logo) {
    out.push(new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 260 }, children: [logo] }));
  }

  out.push(
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: (meta.planTitle || 'Business Plan').toUpperCase(),
          bold: true,
          size: 20,
          font: HEAD_FONT,
          color: accent,
        }),
      ],
    })
  );
  out.push(
    new Paragraph({
      spacing: { after: 120 },
      children: [new TextRun({ text: meta.businessName || 'Your Business', bold: true, size: 52, font: BODY_FONT, color: INK })],
    })
  );
  if (meta.tagline) {
    out.push(
      new Paragraph({
        spacing: { after: 200 },
        children: [new TextRun({ text: meta.tagline, italics: true, size: 26, font: BODY_FONT, color: INK_SOFT })],
      })
    );
  }
  out.push(spacerParagraph(220));

  const kv: { k: string; v: string }[] = [];
  if (meta.preparedFor) kv.push({ k: 'Prepared for', v: meta.preparedFor });
  if (meta.preparedBy) kv.push({ k: 'Prepared by', v: meta.preparedBy });
  if (meta.requestedAmountLabel) kv.push({ k: 'Funding requested', v: meta.requestedAmountLabel });
  if (meta.dateLabel) kv.push({ k: 'Date', v: meta.dateLabel });
  if (kv.length) {
    out.push(kvTable(kv, accent));
    out.push(spacerParagraph(160));
  }

  const contact = [meta.contactEmail, meta.contactPhone, meta.contactWebsite, meta.contactAddress].filter(Boolean).join('  ·  ');
  if (contact) out.push(smallItalic(contact));
  if (meta.preparedFor) {
    out.push(
      new Paragraph({
        spacing: { before: 60 },
        children: [new TextRun({ text: `Submitted to ${meta.preparedFor}`, italics: true, size: 18, color: INK_SOFT })],
      })
    );
  }

  out.push(new Paragraph({ children: [new PageBreak()] }));
  return out;
}

/**
 * Builds the full Word document for a business plan.
 * `plan` may come straight from the client (JSON) — it is only read.
 */
export function buildPlanDocx(plan: PlanDocument, brand?: DocxBrand): Document {
  const accent = hex6(brand?.accentColor, DEFAULT_ACCENT);
  const brandName = brand?.businessName || plan.meta.businessName || 'Business';
  const headerLabel = `${brandName} — ${plan.meta.planTitle || 'Business Plan'}`;

  const children: (Paragraph | Table | TableOfContents)[] = [];
  children.push(...coverChildren(plan, brand, accent));

  // Table of contents (a live Word field — page numbers populate on open).
  children.push(
    new Paragraph({
      spacing: { after: 160 },
      children: [new TextRun({ text: 'Table of Contents', bold: true, size: 32, font: HEAD_FONT, color: INK })],
    }),
    new TableOfContents('Table of Contents', { hyperlink: true, headingStyleRange: '1-2' }),
    new Paragraph({
      spacing: { before: 120, after: 0 },
      children: [new TextRun({ text: 'Page numbers refresh automatically when this document is opened in Microsoft Word (say Yes if prompted to update fields).', italics: true, size: 15, color: '9AA1A9' })],
    }),
    new Paragraph({ children: [new PageBreak()] })
  );

  // Chapters
  for (const chapter of plan.chapters || []) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        pageBreakBefore: true,
        spacing: { before: 0, after: 120 },
        children: [new TextRun({ text: `${chapter.number}. ${chapter.title}`, bold: true, size: 32, font: HEAD_FONT, color: accent })],
      })
    );
    if (chapter.summary) {
      children.push(
        new Paragraph({
          spacing: { after: 220 },
          children: [new TextRun({ text: chapter.summary, italics: true, size: 21, color: INK_SOFT })],
        })
      );
    }
    chapter.subsections.forEach((sub, i) => {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
          children: [new TextRun({ text: `${chapter.number}.${i + 1}  ${sub.title}`, bold: true, size: 25, font: HEAD_FONT, color: '2A2F36' })],
        })
      );
      for (const b of sub.blocks || []) children.push(...blockChildren(b, accent));
    });
  }

  return new Document({
    creator: 'StacFund AI',
    title: `${plan.meta.businessName} — ${plan.meta.planTitle || 'Business Plan'}`,
    description: plan.meta.tagline || undefined,
    features: { updateFields: true },
    styles: {
      default: { document: { run: { font: BODY_FONT, size: BODY_SIZE, color: INK } } },
      paragraphStyles: [
        {
          id: 'Heading1',
          name: 'Heading 1',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { font: HEAD_FONT, size: 32, bold: true, color: accent },
          paragraph: { spacing: { before: 240, after: 140 } },
        },
        {
          id: 'Heading2',
          name: 'Heading 2',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { font: HEAD_FONT, size: 25, bold: true, color: INK },
          paragraph: { spacing: { before: 200, after: 100 } },
        },
      ],
    },
    sections: [
      {
        properties: { page: A4_PAGE, titlePage: true },
        headers: { default: contentHeader(headerLabel, accent), first: emptyHeaderFooter().header },
        footers: { default: pageFooter(), first: emptyHeaderFooter().footer },
        children,
      },
    ],
  });
}

/** Builds a clean, unbranded text-only Word document for Orbital users. */
function buildPlainTextPlanDocx(plan: PlanDocument): Document {
  const PLAIN_INK = '111111';
  const children: Paragraph[] = [];
  const meta = plan.meta;

  children.push(
    new Paragraph({
      spacing: { after: 120 },
      children: [new TextRun({ text: meta.businessName || 'Your Business', bold: true, size: 36, font: BODY_FONT, color: PLAIN_INK })],
    }),
    new Paragraph({
      spacing: { after: 120 },
      children: [new TextRun({ text: meta.planTitle || 'Business Plan', bold: true, size: 28, font: BODY_FONT, color: PLAIN_INK })],
    })
  );

  if (meta.tagline) {
    children.push(bodyParagraph(meta.tagline));
  }

  const metaLines = [
    meta.preparedFor ? `Prepared for: ${meta.preparedFor}` : '',
    meta.preparedBy ? `Prepared by: ${meta.preparedBy}` : '',
    meta.requestedAmountLabel ? `Funding requested: ${meta.requestedAmountLabel}` : '',
    meta.dateLabel ? `Date: ${meta.dateLabel}` : '',
    [meta.contactEmail, meta.contactPhone, meta.contactWebsite, meta.contactAddress].filter(Boolean).join(' · '),
  ].filter(Boolean);

  metaLines.forEach((line) => children.push(bodyParagraph(line)));
  children.push(spacerParagraph(160));

  for (const chapter of plan.chapters || []) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 100 },
        children: [new TextRun({ text: `${chapter.number}. ${chapter.title}`, bold: true, size: 28, font: BODY_FONT, color: PLAIN_INK })],
      })
    );
    if (chapter.summary) children.push(bodyParagraph(chapter.summary));

    chapter.subsections.forEach((sub, i) => {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 80 },
          children: [new TextRun({ text: `${chapter.number}.${i + 1} ${sub.title}`, bold: true, size: 24, font: BODY_FONT, color: PLAIN_INK })],
        })
      );

      for (const b of sub.blocks || []) {
        switch (b.type) {
          case 'paragraph':
          case 'callout':
            if (b.text) children.push(bodyParagraph(b.text));
            break;
          case 'heading':
            if (b.text) {
              children.push(
                new Paragraph({
                  spacing: { before: 120, after: 60 },
                  children: [new TextRun({ text: b.text, bold: true, size: 22, font: BODY_FONT, color: PLAIN_INK })],
                })
              );
            }
            break;
          case 'bullets':
            if (b.title) children.push(bodyParagraph(b.title));
            (b.items || []).forEach((item) => children.push(bulletParagraph(item)));
            break;
          case 'sources':
            (b.items || []).forEach((item) => children.push(bodyParagraph(`Source: ${item}`)));
            break;
          case 'twoCol':
            if (b.left?.title) children.push(bodyParagraph(b.left.title));
            (b.left?.items || []).forEach((item) => children.push(bulletParagraph(item)));
            if (b.right?.title) children.push(bodyParagraph(b.right.title));
            (b.right?.items || []).forEach((item) => children.push(bulletParagraph(item)));
            break;
          case 'stats':
            (b.stats || []).forEach((st) =>
              children.push(bulletParagraph(`${st.label}: ${st.value}`))
            );
            break;
          case 'table':
            if (b.table?.caption) children.push(bodyParagraph(b.table.caption));
            if (b.table?.columns?.length) {
              children.push(bodyParagraph(b.table.columns.join(' | ')));
              (b.table.rows || []).forEach((row) => children.push(bodyParagraph(row.join(' | '))));
            }
            break;
          case 'swot':
            if (b.swot) {
              (
                [
                  ['Strengths', b.swot.strengths || []],
                  ['Weaknesses', b.swot.weaknesses || []],
                  ['Opportunities', b.swot.opportunities || []],
                  ['Threats', b.swot.threats || []],
                ] as const
              ).forEach(([label, items]) => {
                if (items.length) {
                  children.push(bodyParagraph(`${label}:`));
                  items.forEach((item) => children.push(bulletParagraph(item)));
                }
              });
            }
            break;
          case 'kv':
            if (b.kv?.title) children.push(bodyParagraph(b.kv.title));
            (b.kv?.rows || []).forEach((row) => children.push(bodyParagraph(`${row.k}: ${row.v}`)));
            break;
          case 'chart':
            if (b.chart?.title) children.push(bodyParagraph(b.chart.title));
            if (b.chart?.points?.length) {
              const hasSecond = Boolean(b.chart.points2?.length);
              const cols = hasSecond
                ? ['Period', b.chart.seriesLabel || 'Value', b.chart.seriesLabel2 || 'Comparison']
                : ['Period', b.chart.seriesLabel || 'Value'];
              children.push(bodyParagraph(cols.join(' | ')));
              b.chart.points.forEach((pt, idx) => {
                const row = hasSecond
                  ? [pt.label, String(pt.value), String(b.chart!.points2?.[idx]?.value ?? '')]
                  : [pt.label, String(pt.value)];
                children.push(bodyParagraph(row.join(' | ')));
              });
            }
            break;
        }
      }
    });
  }

  return new Document({
    creator: 'StacFund AI',
    title: `${meta.businessName || 'Business'} — ${meta.planTitle || 'Business Plan'} (Plain Text)`,
    styles: {
      default: { document: { run: { font: BODY_FONT, size: BODY_SIZE, color: PLAIN_INK } } },
    },
    sections: [{ properties: { page: A4_PAGE }, children }],
  });
}

/** Serialises the document to a .docx buffer. */
export async function planDocxBuffer(
  plan: PlanDocument,
  brand?: DocxBrand,
  opts: { plainTextOnly?: boolean } = {}
): Promise<Buffer> {
  const doc = opts.plainTextOnly ? buildPlainTextPlanDocx(plan) : buildPlanDocx(plan, brand);
  return Packer.toBuffer(doc);
}
