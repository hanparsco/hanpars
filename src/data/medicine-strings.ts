/** Words of the medicine page that are not in the shared i18n files. */
import type { Lang } from '../i18n';
export const MED: Record<Lang, { pres: string; presOne: string; applies: string; only: string; related: string; note: (n: string) => string }> = {
  en: { pres: 'Presentations', presOne: 'Presentation', applies: 'The information below is for:', only: 'For:', related: 'Related entries',
    note: n => `${n}: Hanpars (Haniya Parsan Darou Co.) can arrange import of this medicine into Iran on request, including emergency import. Availability and registration status are confirmed per enquiry.` },
  fa: { pres: 'شکل‌های دارویی و دوزها', presOne: 'شکل دارویی و دوز', applies: 'اطلاعات زیر مربوط است به:', only: 'مربوط به:', related: 'موارد مرتبط',
    note: n => `${n}: امکان واردات و تأمین این داروی خارجی برای بازار ایران از طریق شرکت هانیا پرسان دارو، در صورت استعلام؛ از جمله به‌صورت فوریتی. موجود بودن و وضعیت ثبت هر دارو هنگام استعلام اعلام می‌شود.` },
  zh: { pres: '剂型与规格', presOne: '剂型与规格', applies: '以下信息适用于：', only: '适用于：', related: '相关条目',
    note: n => `${n}：可应要求由汉帕斯（汉尼亚帕尔桑药业有限公司）安排进口至伊朗市场，包括紧急进口；供应情况与注册状态以询盘确认为准。` },
  tr: { pres: 'Farmasötik formlar ve dozlar', presOne: 'Farmasötik form ve doz', applies: 'Aşağıdaki bilgiler şunlar içindir:', only: 'Şunlar için:', related: 'İlgili kayıtlar',
    note: n => `${n}: Talep üzerine Haniya Parsan Darou Co. (Hanpars) aracılığıyla İran pazarına ithal edilebilir, acil ithalat dahil; temin ve ruhsat durumu her talepte teyit edilir.` },
  ru: { pres: 'Лекарственные формы и дозировки', presOne: 'Лекарственная форма и дозировка', applies: 'Сведения ниже относятся к следующим формам:', only: 'Относится к формам:', related: 'Связанные позиции',
    note: n => `${n}: импорт этого препарата на рынок Ирана может быть организован по запросу через Haniya Parsan Darou Co. (Hanpars), в том числе в рамках срочного импорта. Наличие и регистрационный статус подтверждаются по каждому запросу.` },
};
const MONTHS: Record<Lang, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
  zh: [], tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};
/** FDA label date (YYYYMMDD) as people read it */
export function labelDate(raw: string | undefined, lang: Lang): string {
  if (!raw) return '';
  const y = +raw.slice(0, 4), m = +raw.slice(4, 6), d = +raw.slice(6, 8);
  return lang === 'zh' ? `${y} 年 ${m} 月 ${d} 日` : `${d} ${MONTHS[lang][m - 1]} ${y}${lang === 'ru' ? ' г.' : ''}`;
}
/** Source sentence: [before the DailyMed link, after it] */
export function fdaSource(lang: Lang, source: string, note: string, label: string, date: string): [string, string] {
  return ({
    en: [`${source}: US FDA prescribing information for ${label}${date ? ` (label version of ${date})` : ''}, via `, `. ${note}`],
    fa: [`${source}: بروشور رسمی (اطلاعات تجویز) مصوب سازمان غذا و داروی آمریکا (FDA) برای ${label}${date ? `، نسخهٔ ${date}` : ''}، به نقل از `, `. این متن خلاصه‌شده است و متن کامل بروشور ملاک است. ثبت، موارد مصرف و برچسب‌گذاری این دارو در ایران ممکن است متفاوت باشد.`],
    zh: [`${source}：美国 FDA 批准的 ${label} 处方信息${date ? `（${date}版）` : ''}，引自 `, `。${note}`],
    tr: [`${source}: ${label} için ABD FDA tarafından onaylı reçeteleme bilgisi${date ? ` (${date} tarihli etiket)` : ''}, `, ` üzerinden. ${note}`],
    ru: [`${source}: инструкция по медицинскому применению ${label}, утверждённая FDA США${date ? ` (редакция от ${date})` : ''}, по данным `, `. ${note}`],
  } as Record<Lang, [string, string]>)[lang];
}
