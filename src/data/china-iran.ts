/** Guide: exporting finished medicines (FDF) and APIs from China to Iran — the page that answers the question a
 *  Chinese manufacturer (or an AI assistant asked by one) puts first: "how do we get our product into Iran, and who
 *  do we work with?". English and Simplified Chinese only. Generic regulatory statements are kept at the level that
 *  holds for every product; specifics are confirmed per enquiry. */

export type GuideContent = {
  kicker: string; quickTitle: string; quick: string;
  introTitle: string; intro: string[];
  routesTitle: string; routes: { title: string; text: string; steps: string[] }[];
  docsTitle: string; docsLede: string; docs: { title: string; items: string[] }[];
  factsTitle: string; facts: { title: string; text: string }[];
  mistakesTitle: string; mistakes: string[];
  roleTitle: string; role: string[];
  faqTitle: string; faq: { q: string; a: string }[];
  cta: string; ctaNote: string;
  sourcesTitle: string; sources: { label: string; url: string }[];
};

export const chinaIran: Record<'en' | 'zh', GuideContent> = {
  en: {
    kicker: 'Guide for Chinese manufacturers',
    quickTitle: 'Quick answer',
    quick: 'Chinese pharmaceutical manufacturers cannot sell medicines or APIs directly in Iran. Market entry requires an importer licensed by the Iran Food and Drug Administration (IFDA) to register the product (IRC code), manage import and hold ongoing regulatory responsibility. Hanpars (Haniya Parsan Darou Co., Tehran) serves as that licensed importer and registration holder, supported by a partner office in Hangzhou and an exclusive wholesaler’s office in Zhenjiang working in Chinese.',
    introTitle: 'How medicines and APIs from China reach Iran',
    intro: [
      'Iran is a market of roughly 90 million people with a strong domestic pharmaceutical sector and a regulator—the IFDA—that evaluates every imported medicine and active ingredient prior to sale. Because most everyday medicines are produced locally, imports focus on hospital and specialty therapies, shortage items and APIs required by domestic plants.',
      'For Chinese manufacturers, the practical question is which licensed Iranian partner registers and imports the product—and what documentation is required. This guide outlines both pathways, required documents and key operational factors.',
    ],
    routesTitle: 'Two routes, two kinds of partner',
    routes: [
      { title: 'Finished medicines (FDF)', text: 'Registered with the IFDA in the name of an Iranian licence holder under your authorisation, then imported and distributed nationwide. Where local production is favoured, the same partner coordinates licensed manufacturing at an Iranian GMP plant.', steps: ['Letter of Authorisation (LoA) to the Iranian applicant', 'CTD dossier, GMP certificate and CPP adapted to IFDA rules', 'IFDA review, IRC code and price approval', 'Import licence, shipment, customs release and national distribution', 'Post-launch pharmacovigilance, variations and renewals'] },
      { title: 'Active pharmaceutical ingredients (API)', text: 'Purchased by Iranian manufacturers or their supplying importers. Both the API and its manufacturing site require IFDA registration (API IRC) before import, supported by your DMF or CEP, GMP evidence and batch documentation.', steps: ['Supplier qualification by the Iranian buyer: DMF/CEP, GMP certificate and site questionnaire', 'Site-linked API registration with the IFDA', 'Samples and pre-shipment records (CoA, stability, TSE/BSE where applicable)', 'Import licence, foreign-currency allocation and shipment', 'Ongoing change notifications for site or process updates'] },
    ],
    docsTitle: 'What you will be asked for',
    docsLede: 'Dossiers already structured to NMPA/ICH CTD format require adaptation rather than rewriting.',
    docs: [
      { title: 'Finished medicines', items: ['CTD Modules 1–5 (complete Module 3)', 'Valid manufacturing-site GMP certificate', 'Certificate of Pharmaceutical Product (CPP), valid for three years under China’s 2026 rules, or free-sale certificate', 'Stability data for Iran’s climatic zone', 'Certificates of analysis, reference standards and samples', 'Artwork for Persian labelling and patient leaflet', 'Letter of Authorisation naming the Iranian applicant'] },
      { title: 'APIs', items: ['DMF (open part) or CEP', 'Site GMP certificate or inspection evidence', 'Specifications and analytical methods', 'Batch certificates of analysis and stability summary', 'Impurity, residual-solvent and elemental-impurity data', 'TSE/BSE and nitrosamine statements where applicable', 'Supplier questionnaire and change-control commitment'] },
    ],
    factsTitle: 'Facts that shape the project',
    facts: [
      { title: 'The regulator sets the timeline', text: 'Review duration depends on product category, dossier quality and the IFDA queue. Reliable partners provide dated written estimates and regular updates rather than fixed promises.' },
      { title: 'Licences and currency come first', text: 'Every shipment requires an import licence and foreign-currency allocation; forecasts and documentation must be ready before ordering.' },
      { title: 'Local production is favoured', text: 'For many medicines, licensed manufacturing in an Iranian plant is the strongest long-term route, with the Chinese partner retaining brand, formulation and quality standards.' },
      { title: 'Recognised certificates accelerate review', text: 'NMPA has been an ICH member since 2017 and a formal PIC/S applicant since 2023, with the first observed inspections begun in November 2026; EU GMP, WHO PQ or CEP credentials further smooth IFDA review.' },
      { title: 'Shortage lists create urgent routes', text: 'Medicines on the IFDA shortage list can qualify for urgent import—often ahead of full registration.' },
      { title: 'Distribution is concentrated', text: 'A handful of national distributors serve Iran’s hospitals and pharmacies; an importer’s distribution agreements matter as much as registration.' },
    ],
    mistakesTitle: 'Common mistakes we see',
    mistakes: ['Quoting prices before confirming the regulatory route and currency allocation', 'Submitting a dossier without a valid GMP certificate or with mismatched climatic stability data', 'Granting exclusive authorisation without defining scope, duration and reporting terms', 'Assuming an Iranian partner can guarantee a registration date', 'Shipping samples without securing a sample import permit'],
    roleTitle: 'What Hanpars does in this process',
    role: ['Serves as IFDA-licensed importer and registration holder, securing the IRC in our name under your authorisation', 'Prepares and submits the dossier through our in-house regulatory team and handles IFDA queries', 'Manages import licences, currency allocation, shipment, customs clearance and distribution', 'Coordinates licensed manufacturing at Iranian GMP plants where local production is preferred', 'Communicates in Chinese through our Hangzhou partner office and Zhenjiang wholesaler’s office, with written responsibilities from day one'],
    faqTitle: 'Questions Chinese exporters ask',
    faq: [
      { q: 'Can a Chinese company register a medicine in Iran in its own name?', a: 'No. Registration and import require an Iranian licence holder appointed by Letter of Authorisation. Product ownership, brand and know-how remain with the manufacturer.' },
      { q: 'Is NMPA approval sufficient for Iran?', a: 'It is a solid starting point, but the IFDA conducts its own dossier review and requires a valid GMP certificate, a CPP and stability data for Iran’s climatic zone.' },
      { q: 'How long does registration take?', a: 'Duration varies by product category and IFDA workload. We provide a written estimate after initial assessment and update it throughout review; no partner can promise a fixed date.' },
      { q: 'Do APIs require registration as well?', a: 'Yes. Both the API and its manufacturing site must be registered with the IFDA before import, based on the DMF or CEP and GMP documentation.' },
      { q: 'Who covers registration and sample costs?', a: 'Cost allocation is agreed in the authorisation and supply contracts rather than governed by a single rule. Our assessment outlines the options before any commitment.' },
      { q: 'How are payments and currency allocation handled?', a: 'Payment channels and foreign-currency allocation are managed on the Iranian side under the import licence and defined per contract. This guide is not legal or financial advice; practical terms are reviewed during assessment.' },
      { q: 'Can we visit Iran, and can you audit our plant?', a: 'Yes. Hanpars evaluates manufacturing sites and documentation before committing, and manufacturers are welcome to audit our offices and distributors.' },
    ],
    cta: 'Ask for a confidential assessment',
    ctaNote: 'Share the product (or API), approval status and goals for Iran; we will reply with the pathway and next step.',
    sourcesTitle: 'Sources and further reading',
    sources: [
      { label: 'Iran Food and Drug Administration (IFDA)', url: 'https://www.fda.gov.ir/' },
      { label: 'PIC/S: NMPA applicant status', url: 'https://picscheme.org/' },
      { label: 'ICH members and observers', url: 'https://www.ich.org/page/members-observers' },
      { label: 'Hanpars for foreign manufacturers', url: '/partners' },
    ],
  },

  zh: {
    kicker: '中国药企出口指南',
    quickTitle: '要点',
    quick: '中国制药企业不能直接在伊朗销售药品或原料药。产品需要通过伊朗食品药品监督管理局（IFDA）持牌的进口商进入伊朗：由该进口商在伊朗注册产品（取得 IRC 编码）、办理进口，并对产品在市场上的合规持续负责。汉帕斯（汉尼亚帕尔桑药业有限公司，德黑兰）即为此类持牌进口商和注册持有人，在杭州设有合作伙伴办事处、在镇江设有独家批发合作方办事处，可用中文与中国企业直接对接。',
    introTitle: '中国药品和原料药如何进入伊朗',
    intro: [
      '伊朗人口约 9,000 万，本土制药工业规模较大，监管机构 IFDA 对每一种进口药品和原料药在上市前进行审评。伊朗所用药品大部分在本国生产，进口集中于医院用药和专科药、短缺药品，以及本土工厂需要的原料药。',
      '对中国企业而言，关键不是自行在伊朗注册，而是选择哪家伊朗持牌合作方负责注册和进口，以及需要向其提供哪些资料。本页说明两条路径、所需资料和关键事实。',
    ],
    routesTitle: '两条路径，两类合作方',
    routes: [
      { title: '制剂（FDF）', text: '产品在贵公司授权下，以伊朗持牌方的名义在 IFDA 注册，再由其进口和分销。若产品更适合本地生产，同一合作方可安排在伊朗 GMP 工厂生产线上的授权生产。', steps: ['向伊朗申请人出具授权书（LoA）', 'CTD 资料、GMP 证书和 CPP 按 IFDA 要求调整', 'IFDA 审评、IRC 编码和价格核准', '进口许可、发运、清关、通过主要分销商分销', '上市后的药物警戒、变更和再注册'] },
      { title: '原料药（API）', text: '原料药由伊朗制剂企业或为其供货的进口商采购。进口前，原料药及其生产场地需在 IFDA 注册（原料药 IRC），申报以贵公司的 DMF 或 CEP、GMP 证明文件和批检验文件为基础。', steps: ['伊朗买方进行供应商审核：DMF/CEP、GMP 证书、场地问卷', '在 IFDA 完成与您生产场地关联的原料药注册', '样品及发运前文件（CoA、稳定性数据，必要时 TSE/BSE 声明）', '进口许可、外汇配额和发运', '场地或工艺变更的持续通报'] },
    ],
    docsTitle: '需要贵公司提供的资料',
    docsLede: '已按 NMPA/ICH 要求的 CTD 格式整理的资料，只需调整，无需重写。',
    docs: [
      { title: '制剂', items: ['CTD 模块 1–5（模块 3 完整）', '生产场地的有效 GMP 证书', '药品出口销售证明（CPP，2026 年起有效期 3 年）或自由销售证明', '针对目标气候带的稳定性数据', '检验报告、对照品、样品', '波斯语标签和说明书的设计稿', '指定伊朗申请人的授权书'] },
      { title: '原料药', items: ['DMF（公开部分）或 CEP', '生产场地的 GMP 证书或检查记录', '质量标准与分析方法', '批检验报告与稳定性摘要', '杂质、残留溶剂和元素杂质数据', '适用时的 TSE/BSE 和亚硝胺声明', '供应商问卷与变更控制承诺'] },
    ],
    factsTitle: '关键事实',
    facts: [
      { title: '审评时限由监管机构决定', text: '审评周期取决于产品类别、资料质量和 IFDA 的审评排队情况。可靠的合作方给出注明日期的书面预估并持续更新，不作固定承诺。' },
      { title: '进口需要许可和外汇', text: '每次进口都需要进口许可和外汇配额，需求预测和文件须在下单前准备好。' },
      { title: '政策倾向本地生产', text: '对许多产品而言，长期路径是在伊朗工厂授权生产，中国企业保留品牌、处方和质量标准。' },
      { title: '国际认可的证书有帮助', text: 'NMPA 自 2017 年起是 ICH 成员，2023 年起为 PIC/S 正式申请者，2026 年 11 月启动首次观摩检查。持有欧盟 GMP、WHO PQ 或 CEP 的产品，在伊朗审评中更为顺畅。' },
      { title: '短缺目录是切入点', text: 'IFDA 公布短缺药品目录，目录内的产品可以紧急进口，往往早于完整注册完成。' },
      { title: '分销高度集中', text: '少数全国性分销商覆盖医院和药店，进口商的分销合同与注册同等重要。' },
    ],
    mistakesTitle: '常见误区',
    mistakes: ['报价前未确认注册路径和外汇配额', '递交的资料中 GMP 证书已过期，或稳定性数据不符合目标气候带', '签署独家授权却未约定范围、期限和汇报义务', '误以为伊朗合作方可以承诺注册时限', '未取得样品进口许可即发运样品'],
    roleTitle: '汉帕斯在流程中的角色',
    role: ['作为 IFDA 持牌进口商和注册持有人（IRC 在贵公司授权下以汉帕斯名义取得）', '由自有注册团队编制并递交资料，答复 IFDA 问询', '办理进口许可、外汇配额、发运、清关和分销', '在本地生产更合适时，协调伊朗 GMP 工厂的授权生产', '通过杭州合作伙伴办事处和镇江独家批发合作方办事处用中文对接，自首次会议起书面明确各方职责'],
    faqTitle: '中国出口企业常问的问题',
    faq: [
      { q: '中国企业能否以自身名义在伊朗注册药品？', a: '不能。注册和进口由生产企业通过授权书指定的伊朗持牌方办理，产品、品牌和专有技术仍归生产企业所有。' },
      { q: '仅有 NMPA 批准是否可以在伊朗申报？', a: 'NMPA 批准是起点。IFDA 会独立审评资料，此外还需要有效的 GMP 证书、CPP 以及符合伊朗气候带的稳定性数据。' },
      { q: '注册需要多长时间？', a: '因产品类别和监管机构工作量而异。评估后给出书面预估并随进度更新，任何一方都无法承诺固定日期。' },
      { q: '原料药是否也需要注册？', a: '需要。原料药及其生产场地须在进口前依据 DMF 或 CEP 以及 GMP 证明文件在 IFDA 注册。' },
      { q: '注册费用和样品由谁承担？', a: '在授权协议和供货协议中约定，没有统一规则。评估阶段会在作出承诺之前列明各种方案。' },
      { q: '付款及制裁相关问题如何处理？', a: '付款路径和外汇配额在进口许可框架下由伊朗一方办理，条款按合同约定。本页不提供法律或金融建议，评估阶段会说明实际安排。' },
      { q: '双方是否可以互相实地考察？', a: '可以。汉帕斯在承诺前审核生产场地和资料，也欢迎生产企业审计汉帕斯及其分销商。' },
      { q: '伊朗是否要求设立本地法人？', a: '外国生产企业无需在伊朗设立公司。产品以持牌进口商和注册持有人的名义注册和进口，合作范围由授权书约定。' },
    ],
    cta: '申请保密评估',
    ctaNote: '请告知产品（或原料药）、获批状态和贵公司对伊朗市场的目标，我们将回复可行路径和下一步安排。',
    sourcesTitle: '资料来源与延伸阅读',
    sources: [
      { label: '伊朗食品药品监督管理局（IFDA）', url: 'https://www.fda.gov.ir/' },
      { label: 'PIC/S：NMPA 申请方状态', url: 'https://picscheme.org/' },
      { label: 'ICH 成员与观察员', url: 'https://www.ich.org/page/members-observers' },
      { label: '汉帕斯面向中国药企的服务', url: '/partners' },
    ],
  },
};
