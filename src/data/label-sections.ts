/** Reject extraction artifacts, preserving every byte of substantive label text. */
const headingOnly: Record<string, readonly string[]> = {
  pregnancy: ['Pregnancy', 'بارداری', 'Gebelik', 'Беременность', '妊娠'],
  warnings: ['Warnings', 'Warnings and precautions', 'Warnings and cautions', 'هشدارها', 'Uyarılar', 'Предупреждения', '警告'],
  dosage: ['Dosage and administration', 'دوز و نحوهٔ مصرف', 'Pozoloji ve uygulama şekli', '用法用量'],
  storage: ['Storage', 'Storage and handling', 'How supplied', 'Storage and supply'],
};
const normalize = (text: string) => text.replace(/\s+/gu, ' ').trim().replace(/[：:.]+$/u, '').toLowerCase();

export function labelSectionText(field: string, value?: string): string {
  if (!value || !value.trim()) return '';
  const normalized = normalize(value);
  if (headingOnly[field]?.some(heading => normalize(heading) === normalized)) return '';
  // An address is not storage information. Keep real storage conditions even if
  // the source also includes a manufacturer attribution in the same paragraph.
  if (field === 'storage' && /^manufactured\s+(?:for|by)\s*:/iu.test(value.trim()) &&
      !/\b(?:stor(?:e|age)|temperature|refrigerat\w*|protect\w*|humidity)\b|°\s*[CF]/iu.test(value)) return '';
  return value;
}

/** Text in the page language, or the English label when the translation is missing or only an extraction artifact. */
export function localizedSection(field: string, localized?: string, english?: string): { text: string; loc: boolean } {
  const own = labelSectionText(field, localized);
  return own ? { text: own, loc: true } : { text: labelSectionText(field, english), loc: false };
}
