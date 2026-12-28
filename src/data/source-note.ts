/** The closing note says the text comes from US FDA labels. On a page whose text (or part of it) comes from the European/WHO
 *  reference summary, that contradicts the source line above it, so the note points to that line instead. */
import type { Lang } from '../i18n';
const FDA: Record<Lang, [string, string]> = {
  en: ['condensed from US FDA prescribing information (public domain, via openFDA and DailyMed)', 'condensed from the source named above'],
  fa: ['از برچسب‌های رسمی FDA آمریکا (در دسترس عموم، از طریق openFDA و DailyMed) خلاصه شده', 'از منبع ذکرشده در بالا خلاصه شده'],
  zh: ['精简自美国 FDA 处方信息（公有领域，来自 openFDA 和 DailyMed）', '精简自上文所列来源'],
  tr: ['ABD FDA reçeteleme bilgilerinden (kamu malı; openFDA ve DailyMed üzerinden) özetlenmiştir', 'yukarıda belirtilen kaynaktan özetlenmiştir'],
  ru: ['по инструкциям, утверждённым FDA США (общественное достояние; через openFDA и DailyMed)', 'по источнику, указанному выше'],
};
export function sourceNote(note: string | string[], lang: Lang, usesEditorial: boolean): string[] {
  const list = Array.isArray(note) ? note : [note];
  if (!usesEditorial) return list;
  if (!list.some(x => x.includes(FDA[lang][0]))) throw new Error(`source-note: FDA phrase not found in the ${lang} note`);
  return list.map(x => x.replace(FDA[lang][0], FDA[lang][1]));
}
