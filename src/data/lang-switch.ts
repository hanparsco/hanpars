/** Where a page's language links lead (header and footer): the same page, or the nearest list when that language has no such page. */
import { localePath, type Lang } from '../i18n';
import { API_NO_PAGE, isApiPage } from './api-lang';
import { isEnglishOnly } from './medicines';
export function switchHref(path: string, to: Lang): string {
  if (/^\/(home|404|verify)(\.html)?\/?$/.test(path)) return localePath('/', to);
  if (to !== 'en' && isEnglishOnly(path)) return localePath('/fdf', to);
  if (API_NO_PAGE.includes(to) && isApiPage(path)) return localePath('/api', to);
  return localePath(path, to);
}
