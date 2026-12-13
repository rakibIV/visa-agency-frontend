import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/client';
import topIllustration from '../../assets/top-illustration.png';
import companyLogo from '../../assets/logo.png';
import {
  UserIcon,
  EnvelopeIcon,
  CreditCardIcon,
  InformationCircleIcon,
  MapPinIcon,
  GlobeAltIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';

// Helper to convert number to words (South Asian numbering system)
function numberToWords(num) {
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen ',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if ((num = num.toString()).length > 9) return 'overflow';
  let n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return '';
  let str = '';
  str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
  str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
  str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
  str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
  str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
  return str.trim() ? str.trim() : 'Zero';
}

export default function ReceiptPrintView({ applicant, payment, companyInfo, currenciesList = [] }) {
  if (!payment) return null;

  React.useEffect(() => {
    const originalTitle = document.title;
    const receiptNo = payment?.receipt_number || payment?.id || applicant?.application_number || applicant?.id || '';
    document.title = `Payment Receipt - ${receiptNo}`;
    return () => {
      document.title = originalTitle;
    };
  }, [payment, applicant]);

  const getOrdinal = (type) => {
    switch (type) {
      case 'INITIAL': return '1st';
      case 'SECOND': return '2nd';
      case 'THIRD': return '3rd';
      default: return '';
    }
  };

  const getCurrencySymbol = (code) => {
    const curr = currenciesList.find(c => c.code === code);
    return curr?.symbol || code || '৳';
  };

  const getCurrencyName = (code) => {
    const curr = currenciesList.find(c => c.code === code);
    return curr?.name || code;
  };

  const paidAmount = Number(payment.amount) || 0;
  const eurAmount = Number(payment.euro_amount) || 0;
  const dbExchangeRate = Number(payment.exchange_rate) || 0;

  const eurRatio = dbExchangeRate > 0
    ? (dbExchangeRate > 1 ? 1 / dbExchangeRate : dbExchangeRate)
    : (paidAmount > 0 && eurAmount > 0 ? eurAmount / paidAmount : 0.00714286);

  const displayExchangeRate = dbExchangeRate > 0
    ? (dbExchangeRate > 1 ? dbExchangeRate.toFixed(2) : (1 / dbExchangeRate).toFixed(2))
    : (eurRatio > 0 ? (1 / eurRatio).toFixed(2) : '140.00');
  const paidCurrency = payment.currency || 'BDT';
  const paidCurrencySymbol = getCurrencySymbol(paidCurrency);
  const paidCurrencyName = getCurrencyName(paidCurrency);

  const amountInWordsPaid = numberToWords(Math.floor(paidAmount)) + ` ${paidCurrencyName} Only`;
  const amountInWordsEUR = numberToWords(Math.floor(eurAmount)) + ' Euros Only';

  // Format Country, Visa, and Job
  const countryDisplayName = (typeof applicant?.country === 'object' ? applicant?.country?.name : applicant?.country) || applicant?.country_name || 'N/A';
  const visaDisplayName = applicant?.visa_name || (typeof applicant?.visa === 'object' ? applicant?.visa?.name : applicant?.visa) || 'N/A';
  const primaryJobDisplayName =
    applicant?.job_name ||
    (typeof applicant?.job === 'object' ? applicant?.job?.title || applicant?.job?.name : null) ||
    (typeof applicant?.job === 'string' && !applicant?.job.includes('-') ? applicant?.job : null) ||
    'N/A';

  const secondaryJobDisplayName =
    applicant?.secondary_job_name ||
    (typeof applicant?.secondary_job === 'object' ? applicant?.secondary_job?.title || applicant?.secondary_job?.name : null) ||
    (typeof applicant?.secondary_job === 'string' && !applicant?.secondary_job.includes('-') ? applicant?.secondary_job : null) ||
    '';

  const receiptNo = payment.receipt_number || `REC-${payment.id}` || 'N/A';
  const paymentDate = payment.payment_date ? new Date(payment.payment_date).toLocaleDateString('en-GB') : 'N/A';
  const paymentType = payment.installment_type || payment.payment_type || 'INITIAL';
  const paymentPurpose = payment.note || payment.remarks || 'Visa Processing Fee';
  const paymentReference = payment.reference || payment.transaction_id || '';

  // Fetch company logos directly if companyInfo.logos is not yet in cache
  const { data: companyLogosList } = useQuery({
    queryKey: ['company-logos-list'],
    queryFn: () => api.get('/company-logos/').then(r => r.data.results ?? r.data).catch(() => []),
    staleTime: 1000 * 60 * 5,
  });

  const allLogos = Array.isArray(companyInfo?.logos) && companyInfo.logos.length
    ? companyInfo.logos
    : (companyLogosList || []);

  const sideBySideLogoObj = allLogos.find(
    (l) => l.title?.toLowerCase().includes('side') || l.serial_number === 3
  );

  // Find "Up & Down" titled logo from DB variations (used as watermark in Main Agreement & Terms and Conditions)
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
    if (!img) return null;
    if (typeof img === 'string') {
      const trimmed = img.trim();
      if (!trimmed) return null;
      return trimmed.startsWith('http') || trimmed.startsWith('data:') || trimmed.startsWith('/')
        ? trimmed
        : `https://res.cloudinary.com/prfvuhln/${trimmed}`;
    }
    return null;
  };

  const headerLogoUrl = getLogoUrl(sideBySideLogoObj?.image) || getLogoUrl(companyInfo?.company_logo) || companyLogo;
  const watermarkLogoUrl = getLogoUrl(upDownLogoObj?.image) || getLogoUrl(companyInfo?.company_logo) || companyLogo;
  const authorizedSignatureUrl = getLogoUrl(payment.authorized_signature_image);

  // Construct Plain Text for QR Code Scanning (unchanged verification payload)
  const qrPlainText = [
    `=== OFFICIAL MONEY RECEIPT ===`,
    `Receipt No: ${receiptNo}`,
    `Date: ${paymentDate}`,
    `Agency: ${companyInfo?.company_name || 'Al Raiyan Group'}`,
    ``,
    `--- APPLICANT DETAILS ---`,
    `Name: ${applicant?.full_name || 'N/A'}`,
    `Application ID: ${applicant?.application_id || 'N/A'}`,
    `Passport No: ${applicant?.passport_number || 'N/A'}`,
    `Destination Country: ${countryDisplayName}`,
    `Visa Scheme: ${visaDisplayName}`,
    `Primary Job (1st Choice): ${primaryJobDisplayName}`,
    secondaryJobDisplayName ? `Secondary Job (2nd Choice): ${secondaryJobDisplayName}` : '',
    ``,
    `--- PAYMENT SUMMARY ---`,
    `Paid Amount: ${paidCurrencySymbol} ${paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${paidCurrency})`,
    `Equivalent Euros: € ${eurAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} EUR`,
    `Exchange Rate: 1 EUR = ${displayExchangeRate} ${paidCurrency}`,
    `Payment Method: ${payment.payment_method || 'CASH'}`,
    paymentReference ? `Transaction / Ref ID: ${paymentReference}` : '',
    `Payment Type: ${getOrdinal(paymentType)} Installment (${paymentType})`,
    `Issued By: ${payment.received_by_name || applicant?.assigned_staff_name || 'System Admin'}`,
    ``,
    `=== VERIFIED BY ${(companyInfo?.company_name || 'AL RAIYAN GROUP').toUpperCase()} ===`,
  ].filter(Boolean).join('\n');

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrPlainText)}`;

  return (
    <>
      <style>{`
        @media print {
          @page { size: A5 landscape; margin: 0 !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          html { font-size: 13px !important; }
          html, body { width: 210mm !important; height: 148mm !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; }
          body > *:not(.print-portal) { display: none !important; }
          .print-portal { display: block !important; position: static !important; width: 210mm !important; height: 148mm !important; overflow: hidden !important; }
        }
      `}</style>
      <div className="w-full print:bg-transparent print:overflow-visible flex justify-center">
        <div
          className="receipt-print-card w-[210mm] min-w-[210mm] max-w-[210mm] print:max-w-full print:min-w-full print:w-full h-[148mm] min-h-[148mm] max-h-[148mm] print:min-h-[148mm] bg-white text-slate-900 shadow-[0_14px_38px_rgba(15,23,42,0.28)] print:shadow-none print:m-0 flex flex-col relative shrink-0 border border-slate-200/90 print:border-none overflow-hidden rounded-lg print:rounded-none"
          style={{ pageBreakAfter: 'avoid', margin: '0 auto' }}
        >
          {/* Corporate Navy & Gold Top Bar */}
          <div className="h-[5px] w-full bg-gradient-to-r from-[#0f2547] via-[#1b3b6f] to-[#c9972c] shrink-0 relative z-20" />

          {/* Subtle Top-Right Decorative Accent — flush to very corner */}
          <img
            src={topIllustration}
            alt=""
            className="absolute top-0 right-0 m-0 p-0 w-40 opacity-[0.14] pointer-events-none z-[1]"
          />

          {/* Subtle Centered Watermark Behind All Content */}
          <div className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 flex items-center justify-center opacity-[0.045] pointer-events-none z-[1]">
            <img
              src={watermarkLogoUrl}
              alt="Company Watermark"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="relative z-10 flex-1 flex flex-col px-5 pt-2.5 pb-2.5 print:px-5 print:py-2 justify-between box-border min-h-0">

            {/* 1. Header Section: Left Logo | Centered Title | Right Metadata Panel */}
            <div className="grid grid-cols-12 items-center gap-3 pb-2 border-b border-slate-200 relative z-20">
              {/* Company Logo */}
              <div className="col-span-4 flex items-center">
                <img
                  src={headerLogoUrl}
                  alt={sideBySideLogoObj?.title || companyInfo?.company_name || 'Company Logo'}
                  className="h-11 max-w-[215px] object-contain object-left"
                />
              </div>

              {/* Centered Document Title */}
              <div className="col-span-4 flex flex-col items-center justify-center text-center">
                <h1 className="text-[21px] font-bold text-[#0f2547] tracking-[0.09em] whitespace-nowrap leading-none uppercase font-serif">
                  MONEY <span className="text-[#1b3b6f]">RECEIPT</span>
                </h1>
                <div className="w-16 h-[1.5px] bg-[#c9972c] my-1 rounded-full" />
                <p className="text-[8px] text-[#9a6f1a] font-bold uppercase tracking-[0.16em] whitespace-nowrap">
                  Official Financial Document
                </p>
              </div>

              {/* Compact Right Metadata Panel */}
              <div className="col-span-4 flex justify-end">
                <div className="bg-slate-50/90 border border-slate-200 rounded-md px-3 py-1.5 min-w-[162px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[8.5px] text-slate-500 font-semibold uppercase tracking-wider">
                      Receipt No
                    </span>
                    <span className="font-mono font-bold text-[11.5px] text-[#0f2547] tracking-tight tabular-nums">
                      {receiptNo}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 mt-1 pt-1 border-t border-slate-200/80">
                    <span className="text-[8.5px] text-slate-500 font-semibold uppercase tracking-wider">
                      Date
                    </span>
                    <span className="font-mono font-semibold text-[10.5px] text-slate-700 tabular-nums">
                      {paymentDate}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Applicant & Destination Information */}
            <div className="bg-slate-50/70 border border-slate-200 rounded-lg px-3.5 py-2 grid grid-cols-12 gap-3.5 items-center">
              {/* Left Column: Applicant Information */}
              <div className="col-span-6 border-r border-slate-200 pr-3.5 min-w-0">
                <p className="text-[8.5px] text-[#1b3b6f] font-bold tracking-[0.11em] uppercase mb-0.5">
                  Received With Thanks From
                </p>
                <h2
                  className="text-[15.5px] font-bold text-slate-900 uppercase font-serif tracking-wide leading-snug truncate"
                  title={applicant?.full_name || ''}
                >
                  {applicant?.full_name || 'N/A'}
                </h2>
                <div className="grid grid-cols-2 gap-3 text-[10.5px] text-slate-600 mt-1">
                  <div className="truncate">
                    <span className="text-slate-500 font-medium">Passport: </span>
                    <span className="text-slate-900 font-mono font-semibold">
                      {applicant?.passport_number || 'N/A'}
                    </span>
                  </div>
                  <div className="truncate">
                    <span className="text-slate-500 font-medium">Nationality: </span>
                    <span className="text-slate-900 font-semibold">
                      {applicant?.profile?.nationality || 'Bangladesh'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Destination & Visa Scheme */}
              <div className="col-span-6 min-w-0">
                <p className="text-[8.5px] text-[#1b3b6f] font-bold tracking-[0.11em] uppercase mb-0.5">
                  Destination Country &amp; Visa Scheme
                </p>
                <div className="flex items-baseline justify-between gap-2 min-w-0">
                  <h2
                    className="text-[15px] font-bold text-[#0f2547] uppercase tracking-wide leading-snug truncate"
                    title={countryDisplayName}
                  >
                    {countryDisplayName}
                  </h2>
                  <span className="text-[10px] text-slate-500 font-medium truncate shrink-0 max-w-[52%]">
                    Visa: <span className="text-slate-900 font-semibold">{visaDisplayName}</span>
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-600 mt-1 truncate">
                  <span className="text-slate-500 font-medium">1st Job: </span>
                  <span className="text-slate-900 font-semibold">{primaryJobDisplayName}</span>
                  {secondaryJobDisplayName && secondaryJobDisplayName !== 'N/A' && (
                    <span className="ml-2.5 text-slate-400">
                      | <span className="text-slate-500 font-medium">2nd Job: </span>
                      <span className="text-slate-900 font-semibold">{secondaryJobDisplayName}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Payment Breakdown (Left) + Digital Verification QR (Right) */}
            <div className="grid grid-cols-12 gap-2.5 items-stretch">

              {/* Payment Breakdown (col-span-8) */}
              <div className="col-span-8 border border-slate-200 rounded-lg px-3.5 py-2.5 bg-white/85 flex flex-col justify-between min-w-0">
                <div>
                  {/* Section Heading + Method/Installment Badge */}
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80 mb-2">
                    <span className="text-[9.5px] font-bold text-[#1b3b6f] uppercase tracking-[0.1em] flex items-center gap-1.5">
                      <CreditCardIcon className="w-3.5 h-3.5 text-[#1b3b6f] shrink-0" />
                      Payment Breakdown
                    </span>
                    <span className="bg-[#eef3fa] text-[#0f2547] border border-[#cbd9ec] text-[9.5px] font-semibold px-2.5 py-0.5 rounded-full capitalize shrink-0">
                      {payment.payment_method?.replace('_', ' ') || 'Cash'} • {getOrdinal(paymentType)} Installment
                    </span>
                  </div>

                  {/* Primary Financial Value + Secondary Euro Equivalent */}
                  <div className="flex items-center justify-between gap-4 bg-slate-50/85 border border-slate-200/85 rounded-md px-3.5 py-2 mb-2">
                    <div className="min-w-0">
                      <span className="text-[8.5px] text-slate-500 font-semibold block uppercase tracking-wider">
                        Paid Amount
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-[22px] font-bold text-[#0f2547] font-mono tracking-tight leading-none tabular-nums">
                          {paidCurrencySymbol} {paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold uppercase">
                          {paidCurrency}
                        </span>
                      </div>
                    </div>

                    <div className="text-right pl-4 border-l border-slate-200 shrink-0">
                      <span className="text-[8.5px] text-slate-500 font-semibold block uppercase tracking-wider mb-0.5">
                        Euro Equivalent
                      </span>
                      <span className="bg-emerald-50/90 text-emerald-900 border border-emerald-200/90 text-[12px] font-bold px-2.5 py-0.5 rounded font-mono inline-block tabular-nums">
                        € {eurAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} EUR
                      </span>
                    </div>
                  </div>

                  {/* In Words Rows */}
                  <div className="space-y-1 text-[10.5px]">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="w-[90px] text-[9px] text-slate-500 font-semibold uppercase tracking-wide shrink-0">
                        In Words ({paidCurrency})
                      </span>
                      <span className="text-slate-800 font-medium italic leading-snug truncate" title={amountInWordsPaid}>
                        {amountInWordsPaid}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="w-[90px] text-[9px] text-slate-500 font-semibold uppercase tracking-wide shrink-0">
                        In Words (EUR)
                      </span>
                      <span className="text-slate-800 font-medium italic leading-snug truncate" title={amountInWordsEUR}>
                        {amountInWordsEUR}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Purpose & Exchange Rate Separation Bar */}
                <div className="flex items-center justify-between gap-3 text-[9.5px] text-slate-600 border-t border-slate-200/80 pt-1.5 mt-2">
                  <div className="truncate min-w-0">
                    <span className="text-slate-500 font-medium">Purpose: </span>
                    <span className="text-slate-900 font-semibold">{paymentPurpose}</span>
                    {paymentReference && (
                      <span className="ml-2 text-slate-400">
                        | <span className="text-slate-500 font-medium">Ref: </span>
                        <span className="font-mono text-slate-800 font-semibold">{paymentReference}</span>
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 pl-2 border-l border-slate-200">
                    <span className="text-slate-500 font-medium">Rate: </span>
                    <span className="text-slate-900 font-mono font-semibold tabular-nums">
                      1 EUR = {paidCurrency} {displayExchangeRate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Digital Verification Card (col-span-4) */}
              <div className="col-span-4 border border-slate-200 rounded-lg bg-slate-50/75 px-3 py-2.5 flex flex-col items-center justify-between text-center relative">
                <div className="flex items-center gap-1.5 text-[9.5px] font-bold text-[#1b3b6f] uppercase tracking-[0.1em]">
                  <ShieldCheckIcon className="w-3.5 h-3.5 text-[#1b3b6f] shrink-0" />
                  Digital Verification
                </div>

                {/* Solid white frame so watermark never interferes with QR readability */}
                <div className="w-[86px] h-[86px] bg-white p-1.5 rounded-md border border-slate-200 shadow-2xs flex items-center justify-center my-1 relative z-20">
                  <img
                    src={qrCodeUrl}
                    alt="Scan Receipt QR"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex flex-col items-center">
                  <span className="bg-[#0f2547] text-white text-[8px] font-bold uppercase tracking-[0.13em] px-3 py-0.5 rounded-full">
                    Scan to Verify
                  </span>
                  <p className="text-[7.5px] text-slate-500 font-medium mt-1 leading-snug px-1">
                    Scan QR code for instant official receipt details.
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Bottom Section: Rebalanced Grid — Paid By Details | Important Note | Signatures */}
            <div className="grid grid-cols-[3.2fr_4.3fr_4.5fr] gap-2.5 items-stretch">
              {/* Paid By Details */}
              <div className="border border-slate-200 rounded-lg px-3 py-2 bg-slate-50/70 flex flex-col justify-between min-w-0">
                <div>
                  <h4 className="text-[9px] font-bold text-[#1b3b6f] uppercase tracking-[0.1em] pb-1 mb-1.5 border-b border-slate-200/80 flex items-center gap-1">
                    <UserIcon className="w-3.5 h-3.5 text-[#1b3b6f] shrink-0" />
                    Paid By Details
                  </h4>
                  <div className="space-y-1 text-[10px]">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-[9px] text-slate-500 font-medium w-10 shrink-0">Name</span>
                      <span className="text-slate-900 font-semibold truncate" title={applicant?.full_name || ''}>
                        {applicant?.full_name || 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-[9px] text-slate-500 font-medium w-10 shrink-0">Father</span>
                      <span className="text-slate-900 font-semibold truncate" title={applicant?.profile?.father_name || ''}>
                        {applicant?.profile?.father_name || 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-[9px] text-slate-500 font-medium w-10 shrink-0">NID</span>
                      <span className="text-slate-900 font-mono font-semibold truncate">
                        {applicant?.nid_number || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Important Note — Wider with comfortable readable line-height */}
              <div className="border border-amber-200/90 bg-amber-50/45 rounded-lg px-3 py-2 flex flex-col min-w-0">
                <h4 className="text-[9px] font-bold text-[#8a5a00] uppercase tracking-[0.1em] pb-1 mb-1.5 border-b border-amber-200/80 flex items-center gap-1">
                  <InformationCircleIcon className="w-3.5 h-3.5 text-[#b47b09] shrink-0" />
                  Important Note
                </h4>
                <p className="text-[8.5px] text-slate-700 font-medium leading-[1.45] text-justify flex-1 overflow-hidden">
                  {payment.important_note || companyInfo?.money_receipt_important_note || 'Refunds for unapproved visa applications shall be processed strictly as per signed agreement clauses upon official written request.'}
                </p>
              </div>

              {/* Official Signature Fields — Compact & Symmetrically Balanced */}
              <div className="border border-slate-200 rounded-lg px-3 py-2 bg-white/85 grid grid-cols-2 gap-3.5 items-end min-w-0">
                {/* Applicant Signature */}
                <div className="flex flex-col justify-end text-center min-w-0">
                  <div className="h-[44px] flex items-end justify-center pb-1" />
                  <div className="w-full border-t border-slate-700 pt-1">
                    <p className="text-[8.5px] font-bold text-[#0f2547] uppercase tracking-wide leading-tight">
                      Applicant Signature
                    </p>
                    <p className="text-[7.5px] text-slate-400 mt-0.5 font-medium">
                      Date: ___ / ___ / ______
                    </p>
                  </div>
                </div>

                {/* Authorized Signature & Seal */}
                <div className="flex flex-col justify-end text-center min-w-0">
                  <div className="h-[44px] flex items-end justify-center pb-1 overflow-hidden">
                    {authorizedSignatureUrl && (
                      <img
                        src={authorizedSignatureUrl}
                        alt="Authorized Signature & Seal"
                        className="max-h-[40px] max-w-[115px] w-auto h-auto object-contain"
                      />
                    )}
                  </div>
                  <div className="w-full border-t border-slate-700 pt-1">
                    <p className="text-[8.5px] font-bold text-[#0f2547] uppercase tracking-wide leading-tight">
                      Authorized Signature &amp; Seal
                    </p>
                    <p className="text-[7.5px] text-slate-400 mt-0.5 font-medium">
                      Date: ___ / ___ / ______
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Terms & Conditions Checkbox Strip */}
            <div className="flex items-center gap-2 px-1 py-0.5 z-20">
              <span
                style={{ width: '13px', height: '13px', border: '1.5px solid #334155' }}
                className="bg-white shrink-0 inline-block rounded-[2px]"
              />
              <p className="text-[8.5px] text-slate-700 font-semibold leading-none">
                I agree to the terms and conditions of the signed agreement including the refund policy.
              </p>
            </div>

            {/* 6. Corporate Navy Footer Banner */}
            <div className="bg-[#0f2547] text-white py-1.5 px-4 text-[8.5px] font-medium flex items-center justify-between gap-4 z-20 shrink-0 rounded-md print:rounded-none">
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <MapPinIcon className="w-3.5 h-3.5 text-[#e0b24c] shrink-0" />
                <span className="truncate">
                  Head Office: {companyInfo?.address || 'Kingdom of Saudi Arabia (KSA)'}
                </span>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="flex items-center gap-1.5">
                  <EnvelopeIcon className="w-3.5 h-3.5 text-[#e0b24c] shrink-0" />
                  <span>{companyInfo?.email || 'alraiyangroup333@gmail.com'}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <GlobeAltIcon className="w-3.5 h-3.5 text-[#e0b24c] shrink-0" />
                  <span>{companyInfo?.website || 'al-raiyangroup.com'}</span>
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
