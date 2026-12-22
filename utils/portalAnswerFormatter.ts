// utils/portalAnswerFormatter.ts
/**
 * Converts either a completed PortalFormTemplate answer map or standard
 * ApplicationWorkflow details + profile data into clean, human-readable
 * copyable sections for the Guided Portal Launchpad.
 */

import { conditionHolds, isBlank } from '../services/formModel';
import type { AnswerMap, PortalFormTemplate, PortalQuestion } from '../services/formModel';
import { isNonProfitEntity } from './orgTypes';

export interface CopyFieldItem {
  id: string;
  label: string;
  value: string;
  portalHint?: string;
}

export interface CopySection {
  id: string;
  title: string;
  fields: CopyFieldItem[];
}

function formatQuestionValue(q: PortalQuestion, raw: string, answers: AnswerMap): { display: string; hint?: string } {
  const trimmed = raw.trim();
  if (q.type === 'choice' && q.options) {
    const match = q.options.find((opt) => opt.value === trimmed);
    const transformed = q.portal?.portalTransform ? String(q.portal.portalTransform(trimmed, answers) ?? '') : '';
    const display = match ? match.label : trimmed;
    const hint =
      transformed && transformed.toLowerCase() !== display.toLowerCase() && transformed !== trimmed
        ? `Portal code: ${transformed}`
        : undefined;
    return { display, hint };
  }
  if (q.type === 'check') {
    return { display: trimmed === 'yes' ? 'Yes — Ready to upload' : 'Not yet attached' };
  }
  return { display: trimmed };
}

/**
 * Formats answers from a matched funder-specific PortalFormTemplate (e.g. SEDFA Peo Pele,
 * TREP, Amavulandlela, NYDA ERP) into cleanly grouped copy-ready sections.
 */
export function buildCopySectionsFromPortalTemplate(
  template: PortalFormTemplate,
  answers: AnswerMap
): CopySection[] {
  const sections: CopySection[] = [];

  for (const section of template.sections) {
    const fields: CopyFieldItem[] = [];
    for (const q of section.questions as PortalQuestion[]) {
      if (q.showIf && !conditionHolds(q.showIf, answers)) continue;
      const raw = answers[q.key];
      if (isBlank(raw)) continue;
      if (q.type === 'check' && raw !== 'yes') continue;

      const { display, hint } = formatQuestionValue(q, raw, answers);
      if (!display) continue;
      fields.push({
        id: `${section.id}:${q.key}`,
        label: q.label,
        value: display,
        portalHint: hint,
      });
    }
    if (fields.length > 0) {
      sections.push({
        id: section.id,
        title: section.title,
        fields,
      });
    }
  }

  return sections;
}

export interface FallbackApplicationDetails {
  businessName: string;
  registrationNumber: string;
  npoNumber?: string;
  pboNumber?: string;
  entityType?: string;
  industry?: string;
  province?: string;
  fundingRequested: string;
  purpose: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  impactFocus?: string;
}

/**
 * Builds copy-ready portal cards for opportunities without a custom portal template,
 * using Step 1 form inputs + saved organisation profile so every online fund gets
 * the Guided Portal Launchpad experience.
 */
export function buildCopySectionsFromApplicationDetails(
  details: FallbackApplicationDetails
): CopySection[] {
  const nonProfit = isNonProfitEntity(details.entityType);
  const orgFields: CopyFieldItem[] = [];
  const contactFields: CopyFieldItem[] = [];
  const fundingFields: CopyFieldItem[] = [];

  if (details.businessName.trim()) {
    orgFields.push({
      id: 'org:name',
      label: nonProfit ? 'Organisation Name' : 'Business Name',
      value: details.businessName.trim(),
    });
  }
  if (details.entityType?.trim()) {
    orgFields.push({
      id: 'org:entityType',
      label: 'Legal Entity Type',
      value: details.entityType.trim(),
    });
  }
  if (details.registrationNumber.trim()) {
    orgFields.push({
      id: 'org:regNumber',
      label: nonProfit ? 'CIPC / NPC Registration Number' : 'CIPC Registration Number',
      value: details.registrationNumber.trim(),
    });
  }
  if (details.npoNumber?.trim()) {
    orgFields.push({
      id: 'org:npoNumber',
      label: 'DSD NPO Registration Number',
      value: details.npoNumber.trim(),
    });
  }
  if (details.pboNumber?.trim()) {
    orgFields.push({
      id: 'org:pboNumber',
      label: 'SARS PBO / Section 18A Number',
      value: details.pboNumber.trim(),
    });
  }
  if (details.industry?.trim()) {
    orgFields.push({
      id: 'org:industry',
      label: nonProfit ? 'Primary Impact Sector' : 'Industry / Sector',
      value: details.industry.trim(),
    });
  }
  if (details.province?.trim()) {
    orgFields.push({
      id: 'org:province',
      label: 'Province',
      value: details.province.trim(),
    });
  }

  if (details.contactName.trim()) {
    contactFields.push({
      id: 'contact:name',
      label: nonProfit ? 'Director / Programme Lead' : 'Primary Contact / Founder',
      value: details.contactName.trim(),
    });
  }
  if (details.contactEmail.trim()) {
    contactFields.push({
      id: 'contact:email',
      label: 'Email Address',
      value: details.contactEmail.trim(),
    });
  }
  if (details.contactPhone.trim()) {
    contactFields.push({
      id: 'contact:phone',
      label: 'Phone / WhatsApp Number',
      value: details.contactPhone.trim(),
    });
  }

  if (details.fundingRequested.trim()) {
    fundingFields.push({
      id: 'funding:amount',
      label: 'Funding Requested',
      value: details.fundingRequested.trim(),
    });
  }
  if (details.purpose.trim()) {
    fundingFields.push({
      id: 'funding:purpose',
      label: nonProfit ? 'Grant Purpose & Programme Outcomes' : 'Purpose of Funding',
      value: details.purpose.trim(),
    });
  }
  if (details.impactFocus?.trim()) {
    fundingFields.push({
      id: 'funding:impact',
      label: 'Target Beneficiaries & Community Impact',
      value: details.impactFocus.trim(),
    });
  }

  const sections: CopySection[] = [];
  if (orgFields.length > 0) {
    sections.push({
      id: 'organisation',
      title: nonProfit ? '1. Organisation & Registration' : '1. Business & Registration',
      fields: orgFields,
    });
  }
  if (contactFields.length > 0) {
    sections.push({
      id: 'contact',
      title: nonProfit ? '2. Leadership & Contact Details' : '2. Founder & Contact Details',
      fields: contactFields,
    });
  }
  if (fundingFields.length > 0) {
    sections.push({
      id: 'funding',
      title: '3. Funding Request & Narrative',
      fields: fundingFields,
    });
  }

  return sections;
}
