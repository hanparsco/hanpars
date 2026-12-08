/** Translated product information and molecule descriptions per language (English is the source). */
import infoFa from './fdf-info.fa.json';
import infoZh from './fdf-info.zh.json';
import infoTr from './fdf-info.tr.json';
import infoRu from './fdf-info.ru.json';
import molFa from './molecules.fa.json';
import molZh from './molecules.zh.json';
import molTr from './molecules.tr.json';
import molRu from './molecules.ru.json';
type Info = Record<string, Record<string, string>>;
export const infoL: Record<'fa' | 'zh' | 'tr' | 'ru', Info> = { fa: infoFa as Info, zh: infoZh as Info, tr: infoTr as Info, ru: infoRu as Info };
export const molDescL: Record<'fa' | 'zh' | 'tr' | 'ru', Record<string, string>> = { fa: molFa, zh: molZh, tr: molTr, ru: molRu as Record<string, string> };
