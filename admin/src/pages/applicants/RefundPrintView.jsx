import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/client';
import topIllustration from '../../assets/top-illustration.png';
import companyLogo from '../../assets/logo.png';
import {
  UserIcon,
  IdentificationIcon,
  GlobeAltIcon,
  DocumentTextIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  CalendarDaysIcon,
  HashtagIcon,
  CheckIcon,
  XMarkIcon,
  ArrowsRightLeftIcon,
  CreditCardIcon,
} from '@heroicons/react/24/outline';

// Helper to convert integer part of number to words (South Asian system)
function numberToWords(num) {
  const nVal = Math.floor(Number(num) || 0);
  if (nVal <= 0) return 'Zero';
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen ',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const s = nVal.toString();
  if (s.length > 9) return 'Overflow';
  const m = ('000000000' + s).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!m) return '';
  let str = '';
  str += m[1] != 0 ? (a[Number(m[1])] || b[m[1][0]] + ' ' + a[m[1][1]]) + 'Crore ' : '';
  str += m[2] != 0 ? (a[Number(m[2])] || b[m[2][0]] + ' ' + a[m[2][1]]) + 'Lakh ' : '';
  str += m[3] != 0 ? (a[Number(m[3])] || b[m[3][0]] + ' ' + a[m[3][1]]) + 'Thousand ' : '';
  str += m[4] != 0 ? (a[Number(m[4])] || b[m[4][0]] + ' ' + a[m[4][1]]) + 'Hundred ' : '';
  str += m[5] != 0 ? (str !== '' ? 'and ' : '') + (a[Number(m[5])] || b[m[5][0]] + ' ' + a[m[5][1]]) : '';
  return str.trim() || 'Zero';
}

function formatDateDMY(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-GB');
  } catch {
    return String(dateStr);
  }
}

export default function RefundPrintView({ applicant, refund, companyInfo, currenciesList = [] }) {
  if (!refund) return null;

  React.useEffect(() => {
    const originalTitle = document.title;
    const receiptNo = refund?.receipt_number || `REF-${refund?.id || ''}`;
    document.title = `Refund Receipt - ${receiptNo}`;
    return () => {
      document.title = originalTitle;
    };
  }, [refund]);

  const methodKey = (refund.refund_method || 'BANK').toUpperCase();
  const isBank = methodKey === 'BANK' || methodKey === 'BANK_TRANSFER';
  const isCheque = methodKey === 'CHEQUE';
  const isCash = methodKey === 'CASH';
  const isWU = methodKey === 'WESTERN_UNION';

  // Resolve 2nd payment for receipt number reference
  const secondPayment =
    applicant?.payments?.find((p) => p.installment_type === 'SECOND') ||
    applicant?.payments?.[applicant.payments.length - 1] ||
    null;
  const secondPaymentReceiptNo =
    secondPayment?.receipt_number ||
    (secondPayment?.id ? `REC-${secondPayment.id}` : 'N/A');

  const getCurrencyName = (code) => {
    const curr = currenciesList.find((c) => c.code === code);
    if (curr?.name) return curr.name;
    if (code === 'BDT') return 'Taka';
    if (code === 'EUR') return 'Euros';
    if (code === 'USD') return 'US Dollars';
    return code || 'Taka';
  };

  const paidCurrency = (refund.currency || secondPayment?.currency || 'BDT').toUpperCase();
  const paidAmount = Number(refund.refund_amount) || 0;
  const eurAmount = Number(refund.euro_amount) || 0;
  const totalBaseEur = Number(refund.refundable_payment_total) || (secondPayment ? Number(secondPayment.euro_amount) || 0 : 0);
  const nonRefundableEur = Math.max(0, Number((totalBaseEur - eurAmount).toFixed(2)));

  const refundPercentage =
    refund.refund_percentage !== undefined && refund.refund_percentage !== null
      ? Number(refund.refund_percentage)
      : 80;
  const nonRefundPercentage = Number(Math.max(0, 100 - refundPercentage).toFixed(2));
  const pctLabel = Number.isInteger(refundPercentage) ? String(refundPercentage) : refundPercentage.toFixed(1);
  const nonPctLabel = Number.isInteger(nonRefundPercentage) ? String(nonRefundPercentage) : nonRefundPercentage.toFixed(1);

  const amountInWords = `${numberToWords(paidAmount)} ${getCurrencyName(paidCurrency)} Only.`;
  const refundIssueDate = formatDateDMY(refund.refund_date || refund.created_at);
  const applicationNo =
    applicant?.application_id ||
    applicant?.application_number ||
    (applicant?.id ? `APP-${String(applicant.id).slice(0, 8)}` : 'N/A');
  const companyName = (companyInfo?.company_name || 'AL-RAIYAN GROUP').toUpperCase();

  const refundBank = refund?.bank_detail_snapshot || applicant?.refund_bank_detail || {};
  const md = refund?.method_details || refundBank?.method_details || {};

  // Fetch company logos for header & watermark
  const { data: companyLogosList } = useQuery({
    queryKey: ['company-logos-list'],
    queryFn: () => api.get('/company-logos/').then((r) => r.data.results ?? r.data).catch(() => []),
    staleTime: 1000 * 60 * 5,
  });

  const allLogos = Array.isArray(companyInfo?.logos) && companyInfo.logos.length
    ? companyInfo.logos
    : (companyLogosList || []);

  const sideBySideLogoObj = allLogos.find(
    (l) => l.title?.toLowerCase().includes('side') || l.serial_number === 3
  );
  const upDownLogoObj = allLogos.find((l) => {
    if (!l?.title) return false;
    const t = l.title.toLowerCase().trim();
    return (
      t.includes('up & down') ||
      t.includes('up and down') ||
      t.includes('up&down') ||
      (t.includes('up') && t.includes('down')) ||
      l.serial_number === 2
    );
  });

  const getLogoUrl = (img) => {
    if (!img || typeof img !== 'string') return null;
    const trimmed = img.trim();
    if (!trimmed) return null;
    return trimmed.startsWith('http') || trimmed.startsWith('data:') || trimmed.startsWith('/')
      ? trimmed
      : `https://res.cloudinary.com/prfvuhln/${trimmed}`;
  };

  const headerLogoUrl = getLogoUrl(sideBySideLogoObj?.image) || getLogoUrl(companyInfo?.company_logo) || companyLogo;
  const watermarkLogoUrl = getLogoUrl(upDownLogoObj?.image) || getLogoUrl(companyInfo?.company_logo) || companyLogo;
  const authorizedSignatureUrl = getLogoUrl(refund.authorized_signature_image);
  const applicantPhotoUrl = getLogoUrl(applicant?.photo);

  // Method-specific configuration matching the 4 reference receipts
  const methodConfig = isCheque
    ? {
        titlePrefix: 'CHEQUE',
        badgeSubtitle: 'Refund via',
        badgeLabel: 'Cheque',
        infoHeader: 'CHEQUE INFORMATION',
        successLine1: 'Cheque Issued',
        successLine2: 'Successfully',
        authTitle: 'IMPORTANT NOTICE – CHEQUE AUTHORIZATION',
        authHasCheckbox: false,
        authText: `I confirm that the cheque details provided are accurate and authorized by me, whether held in my name or a designated third party's name, and authorize ${companyName} to issue the cheque accordingly.`,
        declTitle: 'CHEQUE RECEIPT CONFIRMATION & FINAL DECLARATION',
        declText: `I confirm receipt of the cheque for the refundable amount and declare that I have read, understood, and voluntarily accepted all details and conditions of this Cheque Refund Receipt, signing it without any force or compulsion.`,
      }
    : isCash
    ? {
        titlePrefix: 'CASH',
        badgeSubtitle: 'Refund in',
        badgeLabel: 'Cash',
        infoHeader: 'CASH INFORMATION',
        successLine1: 'Cash Issued',
        successLine2: 'Successfully',
        authTitle: 'IMPORTANT NOTICE – CASH AUTHORIZATION',
        authHasCheckbox: false,
        authText: `I confirm that the cash payment details provided are accurate and authorized by me, whether paid directly to me or my authorized representative, and authorize ${companyName} to disburse the cash accordingly.`,
        declTitle: 'CASH RECEIPT CONFIRMATION & FINAL DECLARATION',
        declText: `I confirm receipt of the cash for the refundable amount and declare that I have read, understood, and voluntarily accepted all details and conditions of this Cash Refund Receipt, signing it without any force or compulsion.`,
      }
    : isWU
    ? {
        titlePrefix: 'WESTERN UNION',
        badgeSubtitle: 'Refund via',
        badgeLabel: 'Western Union',
        infoHeader: 'PAYMENT INFORMATION',
        successLine1: 'Payment',
        successLine2: 'Received Successfully',
        authTitle: 'IMPORTANT NOTICE – PAYMENT AUTHORIZATION',
        authHasCheckbox: true,
        authText: `I confirm that the recipient details provided are accurate and authorized by me, and confirm receipt of the above amount through Western Union Money Transfer with the given MTCN/Reference Number and Date.`,
        declTitle: 'WESTERN UNION RECEIPT CONFIRMATION & FINAL DECLARATION',
        declText: `I confirm receipt of the above payment for the refundable amount and declare that I have read, understood, and voluntarily accepted all details and conditions of this Western Union Refund Receipt, signing it without any force or compulsion.`,
      }
    : {
        titlePrefix: 'BANK TRANSFER',
        badgeSubtitle: 'Refund via',
        badgeLabel: 'Bank Transfer',
        infoHeader: 'BANK TRANSFER INFORMATION',
        successLine1: 'Refund Processed',
        successLine2: 'Successfully',
        authTitle: 'IMPORTANT NOTICE – BANK ACCOUNT AUTHORIZATION',
        authHasCheckbox: true,
        authText: `I confirm that the bank details provided are accurate and authorized by me, whether held in my name or a designated third party's name, and authorize ${companyName} to transfer the refund accordingly.`,
        declTitle: 'BANK TRANSFER RECEIPT CONFIRMATION & FINAL DECLARATION',
        declText: `I confirm receipt of the refundable amount in my designated bank account and declare that I have read, understood and voluntarily accepted all details and conditions of this Bank Transfer Refund Receipt, signing it without any force or compulsion.`,
      };

  // Reusable small circular navy icon badge
  const IconBadge = ({ Icon }) => (
    <span className="w-6 h-6 rounded-full bg-[#103478] text-white flex items-center justify-center shrink-0">
      <Icon className="w-3.5 h-3.5" />
    </span>
  );

  return (
    <>
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 0 !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          html { font-size: 13px !important; }
          html, body { width: 210mm !important; height: 297mm !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; }
          body > *:not(.print-portal) { display: none !important; }
          .print-portal { display: block !important; position: static !important; width: 210mm !important; height: 297mm !important; overflow: hidden !important; }
        }
      `}</style>
      <div className="w-full print:bg-transparent print:overflow-visible flex justify-center">
        <div
          className="refund-print-card w-[210mm] min-w-[210mm] max-w-[210mm] print:w-[210mm] h-[297mm] min-h-[297mm] max-h-[297mm] print:min-h-[297mm] bg-white text-slate-900 shadow-[0_14px_40px_rgba(15,23,42,0.3)] print:shadow-none print:m-0 flex flex-col relative shrink-0 border border-slate-200 print:border-none overflow-hidden rounded-lg print:rounded-none font-sans"
          style={{ pageBreakAfter: 'avoid', margin: '0 auto' }}
        >
          {/* Top-right Navy & Gold Ribbon Accent — flush to very corner */}
          <img
            src={topIllustration}
            alt=""
            className="absolute top-0 right-0 m-0 p-0 w-64 opacity-85 pointer-events-none z-[1]"
          />

          {/* Centered Watermark — matching Agreement tab visibility */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] flex items-center justify-center opacity-15 mix-blend-multiply pointer-events-none z-30">
            <img
              src={watermarkLogoUrl}
              alt="Company Watermark"
              className="w-full h-full object-contain"
            />
          </div>

          {/* Main Inner Sheet */}
          <div className="relative z-10 flex-1 flex flex-col justify-between px-8 pt-6 pb-8 box-border h-full">

            {/* 1. TOP HEADER: Logo Left | Date Issue Middle | Applicant Photo Right */}
            <div className="flex items-start justify-between gap-4 mb-2">
              <div className="flex items-center">
                <img
                  src={headerLogoUrl}
                  alt={companyInfo?.company_name || 'Al-Raiyan Group'}
                  className="h-[68px] max-w-[300px] object-contain object-left"
                />
              </div>

              <div className="flex-1 flex flex-col items-end justify-end self-end pb-1 pr-2">
                <div className="text-[11px] font-bold text-slate-800 whitespace-nowrap">
                  Refund Receipt Date Issue:{' '}
                  <span className="font-mono font-extrabold text-[#0c2d6b] ml-1">{refundIssueDate}</span>
                </div>
              </div>

              {/* Applicant Photo Box */}
              <div className="w-[82px] h-[86px] rounded-md border-2 border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 shadow-xs relative z-20">
                {applicantPhotoUrl ? (
                  <img
                    src={applicantPhotoUrl}
                    alt={applicant?.full_name || 'Applicant'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-12 h-12 text-slate-400" />
                )}
              </div>
            </div>

            {/* 2. NAVY & GOLD PILL BANNER TITLE + SUBTITLE */}
            <div className="mb-3">
              <div className="w-full bg-gradient-to-r from-[#0a2a66] via-[#123f91] to-[#0a2a66] border-2 border-[#d4a438] rounded-full py-2 px-6 text-center shadow-sm">
                <h1 className="text-[24px] font-black tracking-[0.06em] uppercase leading-none">
                  <span className="text-white">{methodConfig.titlePrefix} </span>
                  <span className="text-[#f5c842]">REFUND RECEIPT</span>
                </h1>
              </div>

              <div className="flex items-center justify-center gap-3 mt-1.5">
                <span className="flex-1 h-[1.5px] bg-[#1e5cb3]/50" />
                <p className="text-[14px] font-bold italic text-[#0c2d6b] tracking-wide whitespace-nowrap">
                  ({pctLabel}% Refundable – {nonPctLabel}% Non-Refundable)
                </p>
                <span className="flex-1 h-[1.5px] bg-[#1e5cb3]/50" />
              </div>
            </div>

            {/* 3. APPLICANT INFO & REFUND METHOD BADGE CARD */}
            <div className="border-[1.5px] border-[#3b72b8]/60 rounded-xl px-5 py-3 bg-white/85 grid grid-cols-12 gap-4 items-center mb-3.5 shadow-2xs">
              {/* Left: Applicant Info Rows */}
              <div className="col-span-8 pr-3 border-r border-[#3b72b8]/40 space-y-1.5 text-[13px]">
                <div className="flex items-center gap-2.5">
                  <IconBadge Icon={UserIcon} />
                  <span className="w-[125px] font-bold text-[#0c2d6b] shrink-0">Applicant Name</span>
                  <span className="font-bold text-slate-700">:</span>
                  <span className="font-extrabold text-[#0c2d6b] uppercase truncate">
                    {applicant?.full_name || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <IconBadge Icon={UserIcon} />
                  <span className="w-[125px] font-bold text-[#0c2d6b] shrink-0">Father&apos;s Name</span>
                  <span className="font-bold text-slate-700">:</span>
                  <span className="font-extrabold text-[#0c2d6b] uppercase truncate">
                    {applicant?.profile?.father_name || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <IconBadge Icon={GlobeAltIcon} />
                  <span className="w-[125px] font-bold text-[#0c2d6b] shrink-0">Nationality</span>
                  <span className="font-bold text-slate-700">:</span>
                  <span className="font-bold text-[#0c2d6b] truncate">
                    {applicant?.profile?.nationality || applicant?.country?.nationality || 'Bangladeshi'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <IconBadge Icon={IdentificationIcon} />
                  <span className="w-[125px] font-bold text-[#0c2d6b] shrink-0">Passport No.</span>
                  <span className="font-bold text-slate-700">:</span>
                  <span className="font-mono font-extrabold text-[#0c2d6b] truncate">
                    {applicant?.passport_number || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <IconBadge Icon={DocumentTextIcon} />
                  <span className="w-[125px] font-bold text-[#0c2d6b] shrink-0">Application No.</span>
                  <span className="font-bold text-slate-700">:</span>
                  <span className="font-mono font-extrabold text-[#0c2d6b] truncate">
                    {applicationNo}
                  </span>
                </div>
              </div>

              {/* Right: Method Icon & Label */}
              <div className="col-span-4 flex items-center justify-center gap-3 pl-1">
                <div className="w-16 h-16 rounded-2xl bg-[#eef4fc] border border-[#3b72b8]/30 flex items-center justify-center text-[#0c2d6b] shrink-0">
                  {isCash ? (
                    <BanknotesIcon className="w-10 h-10 text-[#124596]" />
                  ) : isCheque ? (
                    <CreditCardIcon className="w-10 h-10 text-[#124596]" />
                  ) : isWU ? (
                    <ArrowsRightLeftIcon className="w-10 h-10 text-[#124596]" />
                  ) : (
                    <BuildingLibraryIcon className="w-10 h-10 text-[#124596]" />
                  )}
                </div>
                <div className="text-center">
                  <p className="text-[13px] font-bold text-[#0c2d6b] leading-tight">
                    {methodConfig.badgeSubtitle}
                  </p>
                  <p className="text-[16px] font-black text-[#0c2d6b] leading-tight mt-0.5">
                    {methodConfig.badgeLabel}
                  </p>
                </div>
              </div>
            </div>

            {/* 4. REFUND DETAILS CARD */}
            <div className="border-[1.5px] border-[#3b72b8]/60 rounded-xl overflow-hidden bg-white/90 mb-2.5 shadow-2xs">
              {/* Navy Header Strip */}
              <div className="bg-gradient-to-r from-[#0a2a66] via-[#124596] to-[#0a2a66] text-white px-5 py-2 flex items-center justify-between">
                <div className="w-1/4" />
                <h2 className="text-[16px] font-black uppercase tracking-[0.08em] text-center">
                  REFUND DETAILS
                </h2>
                <div className="w-1/4 text-right text-[11px] font-semibold text-blue-100 whitespace-nowrap">
                  Second Payment Receipt No:{' '}
                  <strong className="font-mono text-white">{secondPaymentReceiptNo}</strong>
                </div>
              </div>

              {/* Body: Left Market Value | Right EUR Refundable / Non-Refundable */}
              <div className="p-4 grid grid-cols-12 gap-4 items-center">
                <div className="col-span-6 pr-3 border-r border-slate-300 text-center">
                  <p className="text-[11px] font-bold text-slate-700">
                    Current Market Value of the {pctLabel}% Refundable
                  </p>
                  <div className="text-[20px] font-black tracking-tight mt-1 leading-none">
                    <span className="text-slate-900">Amount: </span>
                    <span className="text-emerald-600 font-mono tabular-nums">
                      {paidCurrency} {paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-bold text-slate-700 mt-1.5">
                    ({amountInWords})
                  </p>
                </div>

                <div className="col-span-6 space-y-2 pl-1">
                  {/* Green Refundable Box */}
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-500/70 rounded-lg overflow-hidden">
                    <div className="flex items-center gap-2.5 px-3 py-1.5">
                      <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <CheckIcon className="w-4 h-4 stroke-[3]" />
                      </span>
                      <span className="text-[13px] font-extrabold text-slate-900">
                        {pctLabel}% Refundable
                      </span>
                    </div>
                    <div className="bg-emerald-100/80 border-l border-emerald-400/70 px-4 py-1.5 font-mono font-black text-[14px] text-slate-900 tabular-nums min-w-[115px] text-center">
                      EUR {eurAmount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                  {/* Red Non-Refundable Box */}
                  <div className="flex items-center justify-between bg-rose-50 border border-rose-400/80 rounded-lg overflow-hidden">
                    <div className="flex items-center gap-2.5 px-3 py-1.5">
                      <span className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                        <XMarkIcon className="w-4 h-4 stroke-[3]" />
                      </span>
                      <span className="text-[13px] font-extrabold text-slate-900">
                        {nonPctLabel}% Non-Refundable
                      </span>
                    </div>
                    <div className="bg-rose-100/80 border-l border-rose-300/80 px-4 py-1.5 font-mono font-black text-[14px] text-slate-900 tabular-nums min-w-[115px] text-center">
                      EUR {nonRefundableEur.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. IMPORTANT NOTICE – REFUND POLICY */}
            <div className="mb-3 px-0.5">
              <p className="text-[11.5px] font-black text-[#b91c1c] uppercase tracking-wide">
                IMPORTANT NOTICE – REFUND POLICY:
              </p>
              <p className="text-[11.5px] font-semibold text-[#991b1b] leading-snug mt-0.5">
                I acknowledge and voluntarily accept that {pctLabel}% of the Second Payment is{' '}
                <strong className="font-black">REFUNDABLE</strong> and the remaining {nonPctLabel}% is strictly{' '}
                <strong className="font-black">NON-REFUNDABLE</strong>, with no future claim against the non-refundable portion.
              </p>
            </div>

            {/* 6. METHOD-SPECIFIC INFORMATION CARD */}
            <div className="border-[1.5px] border-[#3b72b8]/60 rounded-xl overflow-hidden bg-white/90 mb-3 shadow-2xs">
              {/* Navy Header */}
              <div className="bg-gradient-to-r from-[#0a2a66] via-[#124596] to-[#0a2a66] text-white px-5 py-2">
                <h2 className="text-[15px] font-black uppercase tracking-[0.06em]">
                  {methodConfig.infoHeader}
                </h2>
              </div>

              <div className="p-4 grid grid-cols-12 gap-4 items-center">
                {/* Left: Method-Wise Details */}
                <div className="col-span-8 pr-3 border-r border-[#3b72b8]/40 space-y-1.5 text-[13px]">
                  {/* A. BANK TRANSFER */}
                  {isBank && (
                    <>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={BuildingLibraryIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Bank Name</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] truncate">
                          {md.bank_name || refundBank.bank_name || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={BuildingLibraryIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Branch Name</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] truncate">
                          {md.branch_name || refundBank.branch_name || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={UserIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Account Name</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] uppercase truncate">
                          {md.account_name || refundBank.account_holder_name || applicant?.full_name || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={HashtagIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Account No.</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b] truncate">
                          {md.account_number || refundBank.account_number_or_iban || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={GlobeAltIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Routing / SWIFT Code</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b] uppercase truncate">
                          {md.swift_code || refundBank.swift_code || refundBank.routing_number || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={CalendarDaysIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Transfer Date</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b]">
                          {formatDateDMY(md.transfer_date || refund.refund_date)}
                        </span>
                      </div>
                    </>
                  )}

                  {/* B. CHEQUE */}
                  {isCheque && (
                    <>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={BuildingLibraryIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Bank Name</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] truncate">
                          {md.bank_name || refund.cheque_bank_name || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={BuildingLibraryIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Branch Name</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] truncate">
                          {md.cheque_branch_name || refund.cheque_branch_name || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={UserIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Cheque Payee Name</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] uppercase truncate">
                          {md.cheque_payee_name || refund.received_by_name || applicant?.full_name || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={HashtagIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Cheque Number</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b] truncate">
                          {md.cheque_number || refund.cheque_number || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={CalendarDaysIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Cheque Issue Date</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b]">
                          {formatDateDMY(md.cheque_issue_date || refund.cheque_date || refund.refund_date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={BanknotesIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Cheque Amount</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-black text-[15px] text-[#0c2d6b]">
                          {paidCurrency} {Number(md.cheque_amount || paidAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </>
                  )}

                  {/* C. CASH */}
                  {isCash && (
                    <>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={UserIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Payee Name</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] uppercase truncate">
                          {md.payee_name || refund.received_by_name || applicant?.full_name || 'N/A'}
                        </span>
                      </div>
                      {md.payee_relationship && (
                        <div className="flex items-center gap-2.5">
                          <IconBadge Icon={IdentificationIcon} />
                          <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Payee Relationship</span>
                          <span className="font-bold text-slate-700">:</span>
                          <span className="font-extrabold text-[#0c2d6b]">
                            {md.payee_relationship}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={BanknotesIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Cash Amount</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-black text-[16px] text-[#0c2d6b]">
                          {paidCurrency} {Number(md.cash_amount || paidAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={CalendarDaysIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Cash Issue Date</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b]">
                          {formatDateDMY(md.cash_issue_date || refund.refund_date)}
                        </span>
                      </div>
                    </>
                  )}

                  {/* D. WESTERN UNION */}
                  {isWU && (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 text-[#f5c842] font-black text-[10px] tracking-tighter shrink-0">
                          WU
                        </span>
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Transfer Service</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-extrabold text-[#0c2d6b] truncate">
                          {md.transfer_service || 'Western Union'}
                        </span>
                      </div>
                      {md.receiver_name && (
                        <div className="flex items-center gap-2.5">
                          <IconBadge Icon={UserIcon} />
                          <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Receiver Name</span>
                          <span className="font-bold text-slate-700">:</span>
                          <span className="font-extrabold text-[#0c2d6b] uppercase truncate">
                            {md.receiver_name}
                          </span>
                        </div>
                      )}
                      {md.receiver_id_type && (
                        <div className="flex items-center gap-2.5">
                          <IconBadge Icon={IdentificationIcon} />
                          <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Identification Type</span>
                          <span className="font-bold text-slate-700">:</span>
                          <span className="font-extrabold text-[#0c2d6b]">
                            {md.receiver_id_type}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={HashtagIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">MTCN / Reference No.</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b] truncate">
                          {md.tracking_mtcn_number || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={CalendarDaysIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Payment Date</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-extrabold text-[#0c2d6b]">
                          {formatDateDMY(md.transaction_date || refund.refund_date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <IconBadge Icon={BanknotesIcon} />
                        <span className="w-[155px] font-bold text-[#0c2d6b] shrink-0">Amount Received</span>
                        <span className="font-bold text-slate-700">:</span>
                        <span className="font-mono font-black text-[15px] text-[#0c2d6b]">
                          {paidCurrency} {Number(md.amount_received || paidAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Right: Green Success Status Badge */}
                <div className="col-span-4 flex flex-col items-center justify-center text-center pl-1">
                  {isBank ? (
                    <div className="w-14 h-14 rounded-xl bg-[#eef4fc] border border-[#3b72b8]/30 flex items-center justify-center mb-2">
                      <BuildingLibraryIcon className="w-9 h-9 text-[#0c2d6b]" />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-gradient-to-b from-emerald-500 to-green-700 text-white flex items-center justify-center shadow-md mb-2">
                      <CheckIcon className="w-9 h-9 stroke-[3]" />
                    </div>
                  )}
                  <div className="bg-gradient-to-b from-emerald-600 to-green-700 text-white rounded-xl px-4 py-2 shadow-sm w-full">
                    <p className="text-[14px] font-black leading-tight">{methodConfig.successLine1}</p>
                    <p className="text-[13px] font-bold leading-tight mt-0.5">{methodConfig.successLine2}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 7. AUTHORIZATION NOTICE & FINAL DECLARATION */}
            <div className="space-y-2.5 mb-3 px-0.5">
              {/* Authorization Notice */}
              <div className="flex items-start gap-2">
                {methodConfig.authHasCheckbox && (
                  <span
                    style={{ width: '14px', height: '14px', border: '1.75px solid #b91c1c' }}
                    className="bg-white shrink-0 inline-block rounded-[2px] mt-0.5"
                  />
                )}
                <div>
                  <p className="text-[11px] font-black text-[#b91c1c] uppercase tracking-wide leading-tight">
                    {methodConfig.authTitle}
                  </p>
                  <p className="text-[11px] font-semibold text-[#991b1b] leading-snug mt-0.5 text-justify">
                    {methodConfig.authText}
                  </p>
                </div>
              </div>

              {/* Final Confirmation Declaration */}
              <div className="flex items-start gap-2">
                <span
                  style={{ width: '14px', height: '14px', border: '1.75px solid #0f172a' }}
                  className="bg-white shrink-0 inline-block rounded-[2px] mt-0.5"
                />
                <div>
                  <p className="text-[11px] font-black text-slate-900 uppercase tracking-wide leading-tight">
                    {methodConfig.declTitle}
                  </p>
                  <p className="text-[11px] font-medium text-slate-800 leading-snug mt-0.5 text-justify">
                    {methodConfig.declText}
                  </p>
                </div>
              </div>
            </div>

            {/* 8. 3-COLUMN SIGNATURE BLOCK */}
            <div className="grid grid-cols-3 gap-8 pt-2 mt-auto items-end">
              {/* Applicant's Signature */}
              <div className="flex flex-col items-center text-center">
                <div className="h-[52px]" />
                <div className="w-full border-t-[1.5px] border-slate-700 pt-1.5">
                  <p className="text-[12px] font-extrabold text-[#0c2d6b]">
                    Applicant&apos;s Signature
                  </p>
                </div>
              </div>

              {/* Relative's Signature */}
              <div className="flex flex-col items-center text-center">
                <div className="h-[52px]" />
                <div className="w-full border-t-[1.5px] border-slate-700 pt-1.5">
                  <p className="text-[12px] font-extrabold text-[#0c2d6b]">
                    Relative&apos;s Signature
                  </p>
                  <p className="text-[9.5px] font-semibold italic text-slate-600">
                    (Father / Mother / Brother / Wife)
                  </p>
                </div>
              </div>

              {/* Authorized Signature & Company Seal */}
              <div className="flex flex-col items-center text-center">
                <div className="h-[52px] flex items-end justify-center pb-1 overflow-hidden">
                  {authorizedSignatureUrl && (
                    <img
                      src={authorizedSignatureUrl}
                      alt="Authorized Signature & Company Seal"
                      className="max-h-[48px] max-w-[150px] w-auto object-contain"
                    />
                  )}
                </div>
                <div className="w-full border-t-[1.5px] border-slate-700 pt-1.5">
                  <p className="text-[12px] font-extrabold text-[#0c2d6b] leading-tight">
                    Authorized Signature
                  </p>
                  <p className="text-[11.5px] font-extrabold text-[#0c2d6b] leading-tight">
                    &amp; Company Seal
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
