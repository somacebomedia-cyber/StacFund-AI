// utils/orgTypes.ts
/**
 * Shared South African organisation type & compliance helpers so both
 * commercial SMMEs and NGOs / NPOs / NPCs / CBOs / PBOs are treated as
 * first-class entities across Onboarding, Organisation Profile, Vault,
 * and the 4-step Application Command Center.
 */

export interface EntityTypeOption {
  value: string;
  label: string;
  category: 'commercial' | 'nonprofit';
  regPlaceholder: string;
}

export const ENTITY_TYPE_OPTIONS: EntityTypeOption[] = [
  {
    value: 'Private Company',
    label: 'Private Company (Pty Ltd)',
    category: 'commercial',
    regPlaceholder: 'e.g. 2024/123456/07',
  },
  {
    value: 'Sole Proprietor',
    label: 'Sole Proprietor / Freelancer',
    category: 'commercial',
    regPlaceholder: 'Optional ID or trading ref',
  },
  {
    value: 'Cooperative',
    label: 'Co-operative',
    category: 'commercial',
    regPlaceholder: 'e.g. 2024/001234/24',
  },
  {
    value: 'Close Corporation',
    label: 'Close Corporation (CC)',
    category: 'commercial',
    regPlaceholder: 'e.g. 2008/123456/23',
  },
  {
    value: 'NPO',
    label: 'Non-Profit Organisation (NPO)',
    category: 'nonprofit',
    regPlaceholder: 'e.g. 123-456 NPO',
  },
  {
    value: 'NPC',
    label: 'Non-Profit Company (NPC)',
    category: 'nonprofit',
    regPlaceholder: 'e.g. 2024/123456/08',
  },
  {
    value: 'NGO / CBO',
    label: 'NGO / Community-Based Organisation (CBO)',
    category: 'nonprofit',
    regPlaceholder: 'e.g. 123-456 NPO or CBO ref',
  },
  {
    value: 'PBO / Trust',
    label: 'Public Benefit Organisation (PBO) / Trust',
    category: 'nonprofit',
    regPlaceholder: 'e.g. PBO 930012345 / IT1234/2024',
  },
];

export const COMMERCIAL_INDUSTRIES = [
  'Agriculture & Agri-Tech',
  'Retail & E-commerce',
  'Manufacturing',
  'Technology & Software',
  'Tourism & Hospitality',
  'Construction & Engineering',
  'Professional Services',
  'Health & Wellness',
  'Creative & Media',
  'Transport & Logistics',
  'Green Economy & Renewable Energy',
  'Education & Training',
] as const;

export const NONPROFIT_IMPACT_SECTORS = [
  'Community Development & Social Welfare',
  'Youth & Women Empowerment',
  'Education & Early Childhood (ECD)',
  'Health, Nutrition & Care',
  'Environment, Climate & Conservation',
  'Arts, Culture & Heritage',
  'Human Rights, Civic & Legal Aid',
  'Food Security & Rural Livelihoods',
] as const;

export const ALL_SECTORS: string[] = [
  ...COMMERCIAL_INDUSTRIES,
  ...NONPROFIT_IMPACT_SECTORS,
  'Other',
];

const NON_PROFIT_PATTERN = /\b(npo|npc|ngo|cbo|pbo|non[- ]?profit|charity|foundation|community|trust)\b/i;

export function isNonProfitEntity(entityType?: string | null): boolean {
  if (!entityType) return false;
  return NON_PROFIT_PATTERN.test(entityType);
}

export function getRegPlaceholderForEntity(entityType?: string | null): string {
  const found = ENTITY_TYPE_OPTIONS.find((o) => o.value.toLowerCase() === (entityType || '').toLowerCase());
  if (found) return found.regPlaceholder;
  return isNonProfitEntity(entityType) ? 'e.g. 123-456 NPO or 2024/123456/08' : 'e.g. 2024/123456/07';
}

export function categorizeVaultDocument(filename: string): string {
  const lower = filename.toLowerCase();
  if (
    lower.includes('npo') ||
    lower.includes('pbo') ||
    lower.includes('18a') ||
    lower.includes('constitution') ||
    lower.includes('board') ||
    lower.includes('trustee') ||
    lower.includes('moi') ||
    lower.includes('dsd')
  ) {
    return 'NPO / Governance';
  }
  if (lower.includes('cipc') || lower.includes('cor14') || lower.includes('registration')) {
    return 'CIPC';
  }
  if (lower.includes('tax') || lower.includes('sars') || lower.includes('tcs')) {
    return 'Tax';
  }
  if (lower.includes('bank') || lower.includes('statement') || lower.includes('afs') || lower.includes('audit') || lower.includes('financial')) {
    return 'Financial';
  }
  if (lower.includes('bee') || lower.includes('bbbee') || lower.includes('affidavit')) {
    return 'B-BBEE';
  }
  if (lower.includes('id') || lower.includes('passport')) {
    return 'Identity';
  }
  return 'General';
}
