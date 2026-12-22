// utils/plainTextExport.ts
// Structured plain-text serializers and .txt download helper for Orbital text-only mode.

import type { PlanBlock, PlanDocument } from '../services/businessPlan/planSchema';
import { activeSections, type ProposalDocument } from '../services/proposal/proposalSchema';

function formatTextTable(columns: string[], rows: string[][]): string {
  if (!columns.length) return '';
  const header = columns.join(' | ');
  const divider = columns.map((col) => '-'.repeat(Math.max(3, col.length))).join('-+-');
  const body = rows.map((row) => row.map((cell) => String(cell ?? '').replace(/\s+/g, ' ').trim()).join(' | '));
  return [header, divider, ...body].join('\n');
}

function serializePlanBlock(block: PlanBlock): string {
  switch (block.type) {
    case 'paragraph':
      return block.text?.trim() || '';
    case 'heading':
      return block.text ? `${block.text.trim()}\n${'-'.repeat(Math.min(60, block.text.trim().length))}` : '';
    case 'bullets': {
      const lines: string[] = [];
      if (block.title) lines.push(block.title.trim());
      (block.items || []).forEach((item) => {
        if (item.trim()) lines.push(`• ${item.trim()}`);
      });
      return lines.join('\n');
    }
    case 'sources':
      return (block.items || []).filter(Boolean).map((s) => `Source: ${s.trim()}`).join('\n');
    case 'twoCol': {
      const parts: string[] = [];
      if (block.left) {
        const items = (block.left.items || []).map((i) => `• ${i}`).join('\n');
        parts.push([block.left.title, items].filter(Boolean).join('\n'));
      }
      if (block.right) {
        const items = (block.right.items || []).map((i) => `• ${i}`).join('\n');
        parts.push([block.right.title, items].filter(Boolean).join('\n'));
      }
      return parts.filter(Boolean).join('\n\n');
    }
    case 'stats':
      return (block.stats || [])
        .map((st) => `${st.label}: ${st.value}`)
        .join('\n');
    case 'table': {
      if (!block.table?.columns?.length) return '';
      const lines: string[] = [];
      if (block.table.caption) lines.push(block.table.caption);
      lines.push(formatTextTable(block.table.columns, block.table.rows || []));
      return lines.join('\n');
    }
    case 'swot': {
      if (!block.swot) return '';
      const entries: [string, string[]][] = [
        ['Strengths', block.swot.strengths || []],
        ['Weaknesses', block.swot.weaknesses || []],
        ['Opportunities', block.swot.opportunities || []],
        ['Threats', block.swot.threats || []],
      ];
      return entries
        .filter(([, items]) => items.length > 0)
        .map(([title, items]) => `${title}:\n${items.map((i) => `• ${i}`).join('\n')}`)
        .join('\n\n');
    }
    case 'kv': {
      if (!block.kv?.rows?.length) return '';
      const lines: string[] = [];
      if (block.kv.title) lines.push(block.kv.title);
      block.kv.rows.forEach((row) => lines.push(`${row.k}: ${row.v}`));
      return lines.join('\n');
    }
    case 'chart': {
      if (!block.chart?.points?.length) return '';
      const lines: string[] = [];
      if (block.chart.title) lines.push(block.chart.title);
      const hasSecond = Boolean(block.chart.points2?.length);
      const cols = hasSecond
        ? ['Period', block.chart.seriesLabel || 'Value', block.chart.seriesLabel2 || 'Comparison']
        : ['Period', block.chart.seriesLabel || 'Value'];
      const rows = block.chart.points.map((pt, idx) =>
        hasSecond
          ? [pt.label, String(pt.value), String(block.chart!.points2?.[idx]?.value ?? '')]
          : [pt.label, String(pt.value)]
      );
      lines.push(formatTextTable(cols, rows));
      return lines.join('\n');
    }
    case 'callout':
      return block.text ? `Note: ${block.text.trim()}` : '';
    default:
      return '';
  }
}

export function planToPlainText(doc: PlanDocument): string {
  const out: string[] = [];
  const meta = doc.meta;

  out.push((meta.businessName || 'Business').toUpperCase());
  out.push(meta.planTitle || 'Business Plan');
  if (meta.tagline) out.push(meta.tagline);
  out.push('='.repeat(64));

  const metaLines: string[] = [];
  if (meta.preparedFor) metaLines.push(`Prepared for: ${meta.preparedFor}`);
  if (meta.preparedBy) metaLines.push(`Prepared by: ${meta.preparedBy}`);
  if (meta.requestedAmountLabel) metaLines.push(`Funding requested: ${meta.requestedAmountLabel}`);
  if (meta.dateLabel) metaLines.push(`Date: ${meta.dateLabel}`);
  const contact = [meta.contactEmail, meta.contactPhone, meta.contactWebsite, meta.contactAddress]
    .filter(Boolean)
    .join(' · ');
  if (contact) metaLines.push(`Contact: ${contact}`);

  if (metaLines.length) {
    out.push(metaLines.join('\n'));
    out.push('');
  }

  for (const chapter of doc.chapters || []) {
    out.push('');
    const chHeader = `${chapter.number}. ${chapter.title.toUpperCase()}`;
    out.push(chHeader);
    out.push('='.repeat(Math.min(64, chHeader.length)));
    if (chapter.summary) {
      out.push(chapter.summary.trim());
      out.push('');
    }
    chapter.subsections.forEach((sub, idx) => {
      out.push(`${chapter.number}.${idx + 1} ${sub.title}`);
      out.push('-'.repeat(Math.min(56, sub.title.length + 6)));
      const renderedBlocks = (sub.blocks || [])
        .map(serializePlanBlock)
        .filter((chunk) => chunk.trim().length > 0);
      if (renderedBlocks.length) {
        out.push(renderedBlocks.join('\n\n'));
      }
      out.push('');
    });
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function proposalToPlainText(doc: ProposalDocument): string {
  const out: string[] = [];
  const meta = doc.meta;

  out.push('FUNDING PROPOSAL');
  out.push((meta.businessName || 'Business').toUpperCase());
  if (meta.tagline) out.push(meta.tagline);
  out.push('='.repeat(64));

  const metaLines: string[] = [];
  if (meta.preparedFor) metaLines.push(`Prepared for: ${meta.preparedFor}`);
  if (meta.preparedBy) metaLines.push(`Prepared by: ${meta.preparedBy}`);
  if (meta.requestedAmountLabel) metaLines.push(`Funding requested: ${meta.requestedAmountLabel}`);
  if (meta.dateLabel) metaLines.push(`Date: ${meta.dateLabel}`);
  if (meta.contactLine) metaLines.push(`Contact: ${meta.contactLine}`);

  if (metaLines.length) {
    out.push(metaLines.join('\n'));
    out.push('');
  }

  const sections = activeSections(doc);
  sections.forEach((section, idx) => {
    const heading = `${idx + 1}. ${section.title}`;
    out.push(heading);
    out.push('-'.repeat(Math.min(60, heading.length)));

    (section.paragraphs || []).forEach((p) => {
      if (p.trim()) out.push(p.trim());
    });

    if (section.bullets?.length) {
      out.push(section.bullets.filter(Boolean).map((b) => `• ${b.trim()}`).join('\n'));
    }

    if (section.stats?.length) {
      out.push(
        section.stats
          .map((st) => `${st.label}: ${st.value}`)
          .join('\n')
      );
    }

    if (section.table?.columns?.length && section.table.rows?.length) {
      if (section.table.caption) out.push(section.table.caption);
      out.push(formatTextTable(section.table.columns, section.table.rows));
    }

    out.push('');
  });

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function downloadPlainTextFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
