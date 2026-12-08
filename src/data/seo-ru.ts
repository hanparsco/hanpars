/** Russian vocabulary for SEO titles and descriptions of product pages: dosage-form names as in ГРЛС (State Register of Medicines)
 * and the EAEU nomenclature of dosage forms ("лиофилизат для приготовления раствора для инъекций", "капли глазные" ...). */
export const FORM_RU: Record<string, string> = {
  INJECTION: 'раствор для инъекций', INJECTABLE: 'раствор для инъекций', TABLET: 'таблетки', CAPSULE: 'капсулы', SOLUTION: 'раствор', POWDER: 'порошок', CREAM: 'крем',
  SUSPENSION: 'суспензия', SYRUP: 'сироп', SPRAY: 'спрей', OINTMENT: 'мазь', GEL: 'гель', SUPPOSITORY: 'суппозитории', AEROSOL: 'аэрозоль',
  LOTION: 'лосьон', INHALANT: 'средство для ингаляций', GRANULE: 'гранулы', GRANULES: 'гранулы', SHAMPOO: 'шампунь', PATCH: 'пластырь', GAS: 'газ медицинский',
  ENEMA: 'раствор ректальный', ELIXIR: 'эликсир', TINCTURE: 'настойка', SOAP: 'мыло', MOUTHWASH: 'раствор для полоскания полости рта', IMPLANT: 'имплантат', DISC: 'порошок для ингаляций',
  PLASTER: 'пластырь', KIT: 'набор', LOZENGE: 'пастилки', LIQUID: 'жидкость', STICK: 'карандаш', 'NAIL LACQUER': 'лак для ногтей', CONCENTRATE: 'концентрат',
  EMULSION: 'эмульсия', OIL: 'масло', GUM: 'жевательная резинка', DOUCHE: 'раствор для спринцевания', INSERT: 'вкладыш', PASTE: 'паста', DROPS: 'капли', FILM: 'плёнки',
};
export const ROUTE_RU: Record<string, string> = {
  ORAL: 'для приёма внутрь', PARENTERAL: 'парентерально', TOPICAL: 'для местного применения', RESPIRATORY: 'ингаляционно', OPHTHALMIC: 'глазные', OTIC: 'ушные', NASAL: 'назальные',
  RECTAL: 'ректально', VAGINAL: 'вагинально', TRANSDERMAL: 'трансдермально', SUBLINGUAL: 'подъязычно', BUCCAL: 'трансбуккально', INTRAVESICAL: 'внутрипузырно',
  DENTAL: 'стоматологическое применение', INHALATION: 'ингаляционно', INTRATHECAL: 'интратекально', INTRAVITREAL: 'интравитреально', CUTANEOUS: 'накожно', URETHRAL: 'уретрально',
  IRRIGATION: 'для орошения', HEMODIALYSIS: 'для гемодиализа', INTRAMUSCULAR: 'внутримышечно', INTRAVENOUS: 'внутривенно', SUBCUTANEOUS: 'подкожно',
  INTRAPERITONEAL: 'внутрибрюшинно', ENDOTRACHEAL: 'эндотрахеально', INTRADERMAL: 'внутрикожно', 'INTRA-ARTICULAR': 'внутрисуставно',
};
export function formRu(form: string, route = ''): string {
  const f = form.toUpperCase(); const r = route.toUpperCase();
  const head = Object.keys(FORM_RU).sort((a, b) => b.length - a.length).find(k => f.startsWith(k));
  let out = head ? FORM_RU[head] : '';
  const inh = r === 'RESPIRATORY' || r === 'INHALATION';
  const lyo = /LYOPHILI[SZ]/.test(f);
  if (head === 'INJECTION' || head === 'INJECTABLE') {
    if (/POWDER|LYOPHILI[SZ]/.test(f)) {
      const base = lyo ? 'лиофилизат' : 'порошок';
      out = /SUSPENSION/.test(f) ? `${base} для приготовления суспензии для инъекций` : /SOLUTION/.test(f) ? `${base} для приготовления раствора для инъекций` : `${base} для приготовления раствора для инъекций`;
    }
    else if (/CONCENTRATE/.test(f)) out = 'концентрат для приготовления раствора для инфузий';
    else if (/SUSPENSION/.test(f)) out = 'суспензия для инъекций';
    else if (/EMULSION/.test(f)) out = 'эмульсия для инфузий';
    else out = 'раствор для инъекций';
  } else if (/DROPS/.test(f)) {
    out = r === 'OPHTHALMIC' ? 'капли глазные' : r === 'OTIC' ? 'капли ушные' : r === 'NASAL' ? 'капли назальные' : 'капли для приёма внутрь';
  } else if (head === 'POWDER') {
    const base = lyo ? 'лиофилизат' : 'порошок';
    out = inh ? 'порошок для ингаляций' : /SUSPENSION/.test(f) ? `${base} для приготовления суспензии${r === 'ORAL' ? ' для приёма внутрь' : ''}` : /SOLUTION/.test(f) ? `${base} для приготовления раствора${r === 'ORAL' ? ' для приёма внутрь' : ''}` : (r === 'ORAL' ? `${base} для приёма внутрь` : base);
  } else if (head === 'SOLUTION' && /CONCENTRATE/.test(f)) {
    out = r === 'HEMODIALYSIS' ? 'концентрат для гемодиализа' : 'концентрат для приготовления раствора для инфузий';
  } else if (head === 'SOLUTION' || head === 'SUSPENSION') {
    const n = head === 'SOLUTION' ? 'раствор' : 'суспензия';
    if (r === 'ORAL') out = `${n} для приёма внутрь`;
    else if (inh) out = `${n} для ингаляций`;
    else if (r === 'OPHTHALMIC') out = head === 'SOLUTION' ? 'капли глазные' : 'суспензия глазная';
    else if (r === 'TOPICAL' || r === 'CUTANEOUS') out = `${n} для наружного применения`;
    else if (r === 'INTRAVENOUS') out = `${n} для внутривенного введения`;
  } else if (head === 'SPRAY') {
    out = r === 'NASAL' ? 'спрей назальный' : r === 'SUBLINGUAL' ? 'спрей подъязычный' : r === 'ORAL' ? 'спрей для местного применения' : inh ? 'аэрозоль для ингаляций дозированный' : r === 'TOPICAL' || r === 'CUTANEOUS' ? 'спрей для наружного применения' : out;
  } else if (head === 'AEROSOL') {
    out = /FOAM/.test(f) ? (r === 'RECTAL' ? 'пена ректальная' : 'пена для наружного применения') : inh ? 'аэрозоль для ингаляций дозированный' : out;
  } else if (head === 'SUPPOSITORY') {
    out = r === 'VAGINAL' ? 'суппозитории вагинальные' : 'суппозитории ректальные';
  } else if (head === 'OINTMENT' && r === 'OPHTHALMIC') out = 'мазь глазная';
  else if (head === 'GEL' && r === 'OPHTHALMIC') out = 'гель глазной';
  else if (head === 'CREAM' && r === 'VAGINAL') out = 'крем вагинальный';
  else if (head === 'GEL' && r === 'VAGINAL') out = 'гель вагинальный';
  else if ((head === 'CREAM' || head === 'OINTMENT' || head === 'GEL') && (r === 'TOPICAL' || r === 'CUTANEOUS')) out = `${out} для наружного применения`;
  else if (head === 'TABLET' && r === 'VAGINAL') out = 'таблетки вагинальные';
  else if (head === 'TABLET' && r === 'SUBLINGUAL') out = 'таблетки подъязычные';
  else if (head === 'CAPSULE' && inh) out = 'капсулы с порошком для ингаляций';
  else if (head === 'CAPSULE' && /LIQUID FILLED/.test(f)) out = 'капсулы мягкие';
  else if (head === 'PATCH') out = r === 'TRANSDERMAL' ? 'трансдермальная терапевтическая система' : 'пластырь';
  if (head === 'TABLET' && /CHEWABLE/.test(f)) out = 'таблетки жевательные';
  // ГРЛС word order: the form first, then its qualifiers ("таблетки, покрытые плёночной оболочкой", "таблетки с пролонгированным высвобождением")
  const quals: string[] = [];
  if (/FILM COATED/.test(f)) quals.push(head === 'CAPSULE' ? 'покрытые оболочкой' : 'покрытые плёночной оболочкой');
  else if (head === 'TABLET' && /\bCOATED\b/.test(f)) quals.push('покрытые оболочкой');
  if (/DELAYED RELEASE|ENTERIC/.test(f)) quals.push(head === 'CAPSULE' ? 'кишечнорастворимые' : 'покрытые кишечнорастворимой оболочкой');
  if (/EXTENDED RELEASE|PROLONGED|SUSTAINED/.test(f)) quals.push('с пролонгированным высвобождением');
  if (/ORALLY DISINTEGRATING|ORODISPERSIBLE/.test(f)) quals.push('диспергируемые в полости рта');
  if (/EFFERVESCENT/.test(f)) quals.push(head === 'TABLET' ? 'шипучие' : 'шипучий');
  if (/LIPOSOMAL/.test(f)) quals.push('липосомальный');
  if (/PREFILLED|SYRINGE/.test(f)) quals.push('в предварительно заполненных шприцах');
  return [out, ...quals].filter(Boolean).join(', ').replace(/^, /, '').trim();
}
