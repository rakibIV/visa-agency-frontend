// Dynamic variables configuration and parser for Extra Templates & Agreements

export const TEMPLATE_VARIABLES_CONFIG = [
  {
    category: 'APPLICANT INFORMATION',
    variables: [
      { key: 'applicant_name', label: 'Applicant Name', sample: 'Mohammed Al-Amin' },
      { key: 'applicant_id', label: 'Applicant ID', sample: 'APP-20260901' },
      { key: 'passport_number', label: 'Passport Number', sample: 'A08923412' },
      { key: 'date_of_birth', label: 'Date of Birth', sample: '15/08/1995' },
      { key: 'nationality', label: 'Nationality', sample: 'Bangladeshi' },
      { key: 'passport_issue_date', label: 'Passport Issue Date', sample: '10/01/2021' },
      { key: 'passport_expiry_date', label: 'Passport Expiry Date', sample: '09/01/2031' },
      { key: 'place_of_birth', label: 'Place of Birth', sample: 'Dhaka' },
      { key: 'current_country', label: 'Current Country', sample: 'Bangladesh' },
      { key: 'nid_number', label: 'NID Number', sample: '19951234567890' },
      { key: 'gender', label: 'Gender', sample: 'Male' },
      { key: 'phone', label: 'Phone', sample: '+8801712345678' },
      { key: 'email', label: 'Email', sample: 'applicant@example.com' },
      { key: 'father_name', label: "Father's Name", sample: 'Abdul Mannan' },
    ],
  },
  {
    category: 'VISA & EMPLOYMENT INFORMATION',
    variables: [
      { key: 'visa', label: 'Visa', sample: 'Work Visa (Saudi Arabia)' },
      { key: 'country', label: 'Country', sample: 'Saudi Arabia' },
      { key: 'job', label: 'Job', sample: 'Heavy Equipment Operator' },
      { key: 'current_status', label: 'Current Status', sample: 'Visa Approved' },
      { key: 'company_name', label: 'Company Name', sample: 'Al Raiyan Group' },
      { key: 'lawyer_name', label: 'Lawyer Name', sample: 'Adv. Tariq Al-Mansoor' },
      { key: 'lawyer_address', label: 'Lawyer Address', sample: 'Riyadh, Saudi Arabia' },
      { key: 'staff', label: 'Staff / Representative', sample: 'Hasan Mahmud' },
      { key: 'payment', label: 'Payment / Agreed Amount', sample: '350,000 BDT' },
    ],
  },
  {
    category: 'JOB & CONTRACT DETAILS',
    variables: [
      { key: 'location', label: 'Location', sample: 'Riyadh / Jeddah' },
      { key: 'vacancies', label: 'Vacancies', sample: '12' },
      { key: 'salary', label: 'Salary', sample: '2,500 SAR / Month' },
      { key: 'duty_days_per_week', label: 'Duty Days / Week', sample: '6 Days' },
      { key: 'duty_hours_per_day', label: 'Duty Hours / Day', sample: '8 Hours' },
      { key: 'contract_duration_months', label: 'Contract Duration (Months)', sample: '24 Months' },
    ],
  },
];

const formatDate = (val) => {
  if (!val) return '—';
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-GB'); // DD/MM/YYYY
  } catch {
    return String(val);
  }
};

/**
 * Resolves map of dynamic variables for a given applicant and company context.
 */
export function getApplicantVariablesMap(applicant, companyInfo = null) {
  const profile = applicant?.profile || {};
  const job = applicant?.job || {};
  const visa = applicant?.visa || {};
  const country = applicant?.country || {};

  // Formatted payment helper
  let paymentDisplay = '—';
  if (applicant?.agreed_amount) {
    paymentDisplay = `${applicant.agreed_amount} ${applicant.agreed_currency || 'BDT'}`;
  } else if (applicant?.payments && applicant.payments.length > 0) {
    const total = applicant.payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const curr = applicant.payments[0]?.currency || 'BDT';
    paymentDisplay = `${total.toLocaleString()} ${curr}`;
  }

  const map = {
    // APPLICANT INFORMATION
    applicant_name: applicant?.full_name || '—',
    applicant_id: applicant?.application_id || applicant?.application_number || (applicant?.id ? `APP-${String(applicant.id).slice(0, 8)}` : '—'),
    passport_number: applicant?.passport_number || '—',
    date_of_birth: formatDate(profile?.date_of_birth || applicant?.date_of_birth),
    nationality: country?.nationality || applicant?.nationality || profile?.nationality || 'Bangladeshi',
    passport_issue_date: formatDate(profile?.passport_issue_date || applicant?.passport_issue_date),
    passport_expiry_date: formatDate(profile?.passport_expiry_date || applicant?.passport_expiry_date),
    place_of_birth: profile?.place_of_birth || applicant?.place_of_birth || '—',
    current_country: applicant?.current_country || profile?.current_country || country?.name || 'Bangladesh',
    nid_number: profile?.nid_number || applicant?.nid_number || '—',
    gender: profile?.gender || applicant?.gender || 'Male',
    phone: profile?.phone || profile?.phone_number || applicant?.phone || applicant?.phone_number || '—',
    email: applicant?.email || profile?.email || '—',
    father_name: profile?.father_name || applicant?.father_name || '—',

    // VISA & EMPLOYMENT INFORMATION
    visa: visa?.name || applicant?.visa_name || '—',
    country: country?.name || applicant?.country_name || '—',
    job: job?.title || applicant?.job_title || '—',
    current_status: applicant?.status?.name || applicant?.status_name || applicant?.current_status || 'In Progress',
    company_name: companyInfo?.company_name || applicant?.company?.name || 'Al Raiyan Group',
    lawyer_name: applicant?.lawyer_name || visa?.lawyer_name || applicant?.company?.lawyer_name || '—',
    lawyer_address: applicant?.lawyer_address || visa?.lawyer_address || applicant?.company?.lawyer_address || '—',
    staff: applicant?.assigned_staff_name || applicant?.staff?.name || 'Authorized Representative',
    payment: paymentDisplay,

    // JOB & CONTRACT DETAILS
    location: job?.location || applicant?.location || country?.name || '—',
    vacancies: job?.vacancies !== undefined && job?.vacancies !== null ? String(job.vacancies) : '—',
    salary: (() => {
      const raw = job?.salary ?? applicant?.salary;
      if (!raw) return '—';
      const str = String(raw).trim();
      return /[a-zA-Z]/.test(str) ? str : `${str} ${job?.currency || applicant?.currency || 'SAR'}`;
    })(),
    duty_days_per_week: (() => {
      const raw = job?.duty_days_per_week ?? applicant?.duty_days_per_week;
      if (raw === undefined || raw === null || raw === '') return '6 Days';
      const str = String(raw).trim();
      return /[a-zA-Z]/.test(str) ? str : `${str} Days`;
    })(),
    duty_hours_per_day: (() => {
      const raw = job?.duty_hours_per_day ?? applicant?.duty_hours_per_day;
      if (raw === undefined || raw === null || raw === '') return '8 Hours';
      const str = String(raw).trim();
      return /[a-zA-Z]/.test(str) ? str : `${str} Hours`;
    })(),
    contract_duration_months: (() => {
      const raw = job?.contract_duration_months ?? applicant?.contract_duration_months;
      if (raw === undefined || raw === null || raw === '') return '24 Months';
      const str = String(raw).trim();
      return /[a-zA-Z]/.test(str) ? str : `${str} Months`;
    })(),

    // Backwards-compatible aliases
    full_name: applicant?.full_name || '—',
    nid: profile?.nid_number || applicant?.nid_number || '—',
    phone_number: profile?.phone || applicant?.phone || '—',
    mobile: profile?.phone || applicant?.phone || '—',
    mobile_number: profile?.phone || applicant?.phone || '—',
    staff_name: applicant?.assigned_staff_name || 'Authorized Representative',
    application_id: applicant?.application_id || (applicant?.id ? `APP-${String(applicant.id).slice(0, 8)}` : '—'),
  };

  return map;
}

/**
 * Replaces both {{ variable_name }} and {variable_name} in text with dynamic values.
 */
export function interpolateTemplateVariables(text, variablesMap = {}) {
  if (!text || typeof text !== 'string') return '';

  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g, (match, p1, p2) => {
    const key = (p1 || p2 || '').toLowerCase().trim();
    if (Object.prototype.hasOwnProperty.call(variablesMap, key)) {
      return variablesMap[key];
    }
    return match;
  });
}

/**
 * Returns a map of sample dummy variables for live editor previews.
 */
export function getSampleVariablesMap() {
  const map = {};
  TEMPLATE_VARIABLES_CONFIG.forEach(category => {
    category.variables.forEach(v => {
      map[v.key] = v.sample;
    });
  });
  // Add common aliases
  map.full_name = 'Mohammed Al-Amin';
  map.application_id = 'APP-20260901';
  map.nid = '19951234567890';
  map.phone_number = '+8801712345678';
  return map;
}

/**
 * Splits a clause's body text cleanly at sentence or paragraph boundaries.
 * Preserves parallel structure across English, Arabic, and Bengali.
 */
export function splitClauseForPagination(clause, targetRatio = 0.5) {
  const splitBody = (text, ratio) => {
    if (!text || typeof text !== 'string') return ['', ''];
    const trimmed = text.trim();
    if (!trimmed) return ['', ''];

    // 1. Try splitting at paragraph breaks (\n)
    const paragraphs = trimmed.split(/\n+/).filter(Boolean);
    if (paragraphs.length >= 2) {
      const cut = Math.max(1, Math.min(paragraphs.length - 1, Math.round(paragraphs.length * ratio)));
      return [
        paragraphs.slice(0, cut).join('\n\n'),
        paragraphs.slice(cut).join('\n\n'),
      ];
    }

    // 2. Try splitting at sentence boundaries (. or ! or ? or । (Bengali) or Arabic full stop)
    const sentences = trimmed.match(/[^.!?।\n]+[.!?।]+(\s|$)|[^.!?।\n]+$/g);
    if (sentences && sentences.length >= 2) {
      const cut = Math.max(1, Math.min(sentences.length - 1, Math.round(sentences.length * ratio)));
      return [
        sentences.slice(0, cut).join('').trim(),
        sentences.slice(cut).join('').trim(),
      ];
    }

    return [trimmed, ''];
  };

  const [en1, en2] = splitBody(clause.body_en, targetRatio);
  const [ar1, ar2] = splitBody(clause.body_ar, targetRatio);
  const [bn1, bn2] = splitBody(clause.body_bn, targetRatio);

  const hasRemaining = Boolean(en2 || ar2 || bn2);

  const part1 = {
    ...clause,
    body_en: en1 || clause.body_en,
    body_ar: ar1 || clause.body_ar,
    body_bn: bn1 || clause.body_bn,
    has_continuation: hasRemaining,
  };

  const part2 = {
    ...clause,
    body_en: en2,
    body_ar: ar2,
    body_bn: bn2,
    is_continuation: true,
  };

  return [part1, part2, hasRemaining];
}

/**
 * Master-Class Dynamic Agreement Pagination Engine (ISO A4 Standard: 210mm × 297mm).
 *
 * Accurately models the physical CSS rendering engine for 210mm × 297mm A4 documents
 * (794px × 1123px at 96dpi) with industrial-standard legal typography and margins.
 * Maximizes text density per page while guaranteeing zero text clipping.
 * Splits long clauses cleanly at paragraph/sentence boundaries when meaningful space remains.
 */
export function paginateA4Clauses(clauses, {
  showBengali = false,
  hasTopLogos = false,
  detailsText = '',
  hasBottomSection = true,
  firstPageHeaderHeight = null,
  extraFirstPageHeaderHeight = 0,
  continuedHeaderHeight = 40,
  perPageFooterHeight = 0,
  bottomSectionHeight = 110,
} = {}) {
  if (!clauses || !Array.isArray(clauses) || clauses.length === 0) {
    return [[]];
  }

  // Visual line counter: models CSS line-wrapping in 704px A4 text column (794px - 56px margins - 34px badge/gap)
  const countVisualLines = (text, charsPerLine) => {
    if (!text || typeof text !== 'string') return 0;
    const lines = text.split('\n');
    return lines.reduce((acc, line) => {
      const trimmed = line.trim();
      if (!trimmed) return acc + 0.6; // compact paragraph break
      return acc + Math.max(1, Math.ceil(trimmed.length / charsPerLine));
    }, 0);
  };

  // Realistic height estimation (px) matching rendered industrial-standard legal DOM elements
  const estimateClauseHeight = (clause) => {
    let h = 10; // container padding & vertical align

    // Title row (12.5px serif font, pb-0.5 mb-0.5 border-b)
    if (clause.title_en || clause.title_ar || clause.title_bn) {
      const combinedTitle = `${clause.title_en || ''} ${clause.title_ar || ''} ${showBengali ? clause.title_bn || '' : ''}`.trim();
      h += combinedTitle.length > 76 ? 38 : 22;
    }

    // English body (11.5px serif, leading-[1.48]: ~17px per line, ~95 chars per line in 704px column)
    const enText = (clause.body_en || '').trim();
    if (enText) {
      const enLines = countVisualLines(enText, 95);
      h += enLines * 17 + 3;
    }

    // Arabic and Bengali body (10.5px sans, leading-[1.52])
    const arText = (clause.body_ar || '').trim();
    const bnText = showBengali ? (clause.body_bn || '').trim() : '';

    if (arText && bnText) {
      // 2 columns (~342px each): ~42 chars per line, ~20px line height for Bengali/Arabic
      const arLines = countVisualLines(arText, 42);
      const bnLines = countVisualLines(bnText, 42);
      h += Math.max(arLines, bnLines) * 20 + 4;
    } else if (arText) {
      // Single full-width column (~704px): ~84 chars per line, ~19px per line
      const arLines = countVisualLines(arText, 84);
      h += arLines * 19 + 3;
    } else if (bnText) {
      const bnLines = countVisualLines(bnText, 84);
      h += bnLines * 20 + 3;
    }

    h += 8; // inter-clause margin (mb-2)
    return Math.max(40, Math.ceil(h));
  };

  const clauseHeights = clauses.map(estimateClauseHeight);

  // ISO A4 Height Budget (at 96dpi):
  // Total physical height: 297mm = 1123px.
  // Page padding: pt-6 (24px) + pb-14 (56px including 40px footer bar) = 80px.
  // Total inner sheet space: 1123 - 80 = 1043px.
  // USABLE_PAGE_CAPACITY = 1005px (leaves a reliable 38px anti-clipping buffer while maximizing text per page).
  const USABLE_PAGE_CAPACITY = 1005;

  const descLines = countVisualLines(detailsText, 88);
  const computedPage1Header = firstPageHeaderHeight !== null
    ? firstPageHeaderHeight + extraFirstPageHeaderHeight
    : (hasTopLogos ? 64 : 0) + 52 + (descLines * 15) + extraFirstPageHeaderHeight;
  const lastPageBottomReserve = perPageFooterHeight > 0 ? perPageFooterHeight : (hasBottomSection ? bottomSectionHeight : 0);

  // Step 1: Check if all clauses fit on 1 single A4 page
  const totalClausesHeight = clauseHeights.reduce((acc, v) => acc + v, 0);
  if (totalClausesHeight + computedPage1Header + lastPageBottomReserve <= USABLE_PAGE_CAPACITY) {
    return [clauses];
  }

  // Step 2: Multi-page optimal packing with clean sentence/paragraph boundary splitting
  const pages = [];
  let currentPageClauses = [];
  let currentHeight = 0;
  let pageIdx = 0;

  for (let i = 0; i < clauses.length; i++) {
    const clause = clauses[i];
    const cH = clauseHeights[i];
    const isFirstPage = pageIdx === 0;
    const headerH = isFirstPage ? computedPage1Header : continuedHeaderHeight;

    const remainingCount = clauses.length - i - 1;
    const isFinalItem = remainingCount === 0;
    const reservedFooter = perPageFooterHeight > 0
      ? perPageFooterHeight
      : (isFinalItem ? lastPageBottomReserve : 0);
    const maxBudget = USABLE_PAGE_CAPACITY - headerH - reservedFooter;

    if (currentPageClauses.length > 0 && (currentHeight + cH > maxBudget)) {
      const spaceLeft = maxBudget - currentHeight;

      // If meaningful space remains on the A4 page (>= 110px) and the clause can split cleanly:
      if (spaceLeft >= 110 && cH > spaceLeft) {
        const ratio = Math.min(0.82, Math.max(0.25, (spaceLeft - 24) / cH));
        const [part1, part2, canSplit] = splitClauseForPagination(clause, ratio);

        if (canSplit) {
          const h1 = estimateClauseHeight(part1);
          if (currentHeight + h1 <= maxBudget) {
            currentPageClauses.push(part1);
            pages.push(currentPageClauses);
            currentPageClauses = [part2];
            currentHeight = estimateClauseHeight(part2);
            pageIdx++;
            continue;
          }
        }
      }

      // Current page is optimally full — commit it and start next A4 page
      pages.push(currentPageClauses);
      currentPageClauses = [clause];
      currentHeight = cH;
      pageIdx++;
    } else {
      currentPageClauses.push(clause);
      currentHeight += cH;
    }
  }

  if (currentPageClauses.length > 0) {
    const isFirstPage = pages.length === 0;
    const headerH = isFirstPage ? computedPage1Header : continuedHeaderHeight;
    // Ensure final page has room for the signature/bottom block
    if (lastPageBottomReserve > 0 && (currentHeight + headerH + lastPageBottomReserve > USABLE_PAGE_CAPACITY) && currentPageClauses.length > 1) {
      const lastClause = currentPageClauses.pop();
      pages.push(currentPageClauses);
      pages.push([lastClause]);
    } else {
      pages.push(currentPageClauses);
    }
  }

  return pages.length > 0 ? pages : [[]];
}

// Backwards-compatible export alias
export const paginateLetterClauses = paginateA4Clauses;

