// components/PortalCopyCards.tsx
import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Copy, Download } from 'lucide-react';
import type { CopySection } from '../utils/portalAnswerFormatter';
import { showToast } from './FeedbackProvider';

interface PortalCopyCardsProps {
  sections: CopySection[];
  /** Optional raw JSON payload for power users (tucked in a collapsible drawer). */
  rawJsonText?: string;
  jsonFileName?: string;
  /** Optional heading override. */
  heading?: string;
}

const PortalCopyCards: React.FC<PortalCopyCardsProps> = ({
  sections,
  rawJsonText,
  jsonFileName = 'portal-application.json',
  heading = 'Portal-Ready Answers',
}) => {
  const [copiedIds, setCopiedIds] = useState<Set<string>>(() => new Set());
  const [justCopiedId, setJustCopiedId] = useState<string | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [showAdvancedJson, setShowAdvancedJson] = useState(false);

  const totalFields = useMemo(
    () => sections.reduce((sum, sec) => sum + sec.fields.length, 0),
    [sections]
  );

  const copiedCount = copiedIds.size;
  const progressPct = totalFields > 0 ? Math.round((copiedCount / totalFields) * 100) : 0;

  const copyValue = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      setJustCopiedId(id);
      window.setTimeout(() => {
        setJustCopiedId((curr) => (curr === id ? null : curr));
      }, 1500);
    } catch {
      showToast(`Could not copy "${label}". Please select and copy manually.`, 'warning');
    }
  };

  const copySection = async (section: CopySection) => {
    const text = section.fields.map((f) => `${f.label}: ${f.value}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIds((prev) => {
        const next = new Set(prev);
        section.fields.forEach((f) => next.add(f.id));
        return next;
      });
      showToast(`Copied all ${section.fields.length} answers from ${section.title}.`, 'success');
    } catch {
      showToast('Could not copy section to clipboard.', 'warning');
    }
  };

  const downloadJson = () => {
    if (!rawJsonText) return;
    const blob = new Blob([rawJsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = jsonFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (sections.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/35 overflow-hidden">
      {/* Header with tabular progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-transparent px-5 py-4">
        <div>
          <h4 className="text-sm font-bold text-slate-950 dark:text-white">{heading}</h4>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Click Copy beside any field as you move through the funder&apos;s online portal.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
            {copiedCount} / {totalFields} copied
          </span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10" aria-hidden="true">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Sections with clean hairline dividers (single elevation, no nested cards) */}
      <div className="divide-y divide-slate-200 dark:divide-white/[0.08]">
        {sections.map((section) => {
          const isCollapsed = Boolean(collapsedSections[section.id]);
          const sectionCopied = section.fields.filter((f) => copiedIds.has(f.id)).length;

          return (
            <div key={section.id}>
              <div className="flex items-center justify-between gap-3 bg-slate-100/80 dark:bg-white/[0.02] px-5 py-3">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedSections((prev) => ({ ...prev, [section.id]: !prev[section.id] }))
                  }
                  aria-expanded={!isCollapsed}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors"
                >
                  <ChevronDown
                    size={15}
                    className={`shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-150 ${
                      isCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                  <span className="truncate">{section.title}</span>
                  <span className="text-slate-600 dark:text-slate-400 font-normal tabular-nums shrink-0">
                    · {sectionCopied}/{section.fields.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void copySection(section)}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-transparent px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.05] hover:text-slate-950 dark:hover:text-white transition-colors"
                >
                  Copy section
                </button>
              </div>

              {!isCollapsed && (
                <div className="divide-y divide-slate-200 dark:divide-white/[0.05] bg-white dark:bg-transparent">
                  {section.fields.map((field) => {
                    const wasCopied = copiedIds.has(field.id);
                    const isFlashing = justCopiedId === field.id;

                    return (
                      <div
                        key={field.id}
                        className="flex items-start justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
                            <span>{field.label}</span>
                            {field.portalHint && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-xs text-cyan-800 dark:text-cyan-300/90">
                                  {field.portalHint}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="mt-1 break-words text-sm font-medium text-slate-950 dark:text-white leading-relaxed">
                            {field.value}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void copyValue(field.id, field.value, field.label)}
                          className={`mt-0.5 inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                            isFlashing || wasCopied
                              ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] text-slate-800 dark:text-slate-200 hover:border-cyan-400 dark:hover:border-cyan-400/40 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 hover:text-cyan-900 dark:hover:text-white'
                          }`}
                        >
                          {wasCopied ? <Check size={14} /> : <Copy size={14} />}
                          <span>{isFlashing ? 'Copied' : wasCopied ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Optional collapsible Advanced JSON export */}
      {rawJsonText && (
        <div className="border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.015] px-5 py-3">
          <button
            type="button"
            onClick={() => setShowAdvancedJson((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200 transition-colors"
          >
            <span>Advanced: Raw Portal JSON Export</span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-150 ${showAdvancedJson ? 'rotate-180' : ''}`}
            />
          </button>

          {showAdvancedJson && (
            <div className="mt-3 space-y-2.5">
              <textarea
                readOnly
                value={rawJsonText}
                onFocus={(e) => e.target.select()}
                className="h-44 w-full rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-black/50 p-3 font-mono text-xs text-slate-800 dark:text-slate-300 focus:outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(rawJsonText);
                    showToast('Raw JSON copied to clipboard.', 'success');
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-transparent px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] whitespace-nowrap"
                >
                  <Copy size={14} /> Copy raw JSON
                </button>
                <button
                  type="button"
                  onClick={downloadJson}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-transparent px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] whitespace-nowrap"
                >
                  <Download size={14} /> Download .json
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PortalCopyCards;
