import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarDaysIcon,
  BuildingLibraryIcon,
  DocumentTextIcon,
  BanknotesIcon,
  GlobeAltIcon,
  PhotoIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  XMarkIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';
import BrandImagePickerModal from './BrandImagePickerModal';

// Convert integer part of a number into words (South Asian system)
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

const PAYMENT_METHODS = [
  { id: 'BANK', label: 'Bank Transfer', icon: BuildingLibraryIcon },
  { id: 'CHEQUE', label: 'Cheque', icon: DocumentTextIcon },
  { id: 'CASH', label: 'Cash', icon: BanknotesIcon },
  { id: 'WESTERN_UNION', label: 'Western Union', icon: GlobeAltIcon },
];

const PAYEE_RELATIONSHIPS = ['Self', 'Father', 'Mother', 'Brother', 'Sister', 'Wife'];
const ID_TYPES = ['Passport', 'National ID (NID)', 'Driving License', 'Birth Certificate', 'Other'];

export default function RefundWizardModal({
  isOpen,
  onClose,
  applicant,
  currenciesList = [],
  companyInfo,
  companyLogosList = [],
  onSubmit,
  isSubmitting = false,
}) {
  const todayStr = new Date().toISOString().split('T')[0];

  // Calculate 2nd payment EUR base automatically from applicant's payments
  const { secondPaymentEuroBase, defaultCurrency } = useMemo(() => {
    const payments = applicant?.payments || [];
    const secondPayments = payments.filter((p) => p.installment_type === 'SECOND');
    const source = secondPayments.length > 0 ? secondPayments : payments;
    const totalEur = source.reduce((acc, p) => acc + (Number(p.euro_amount) || 0), 0);
    const curr = secondPayments[0]?.currency || payments[0]?.currency || 'BDT';
    return {
      secondPaymentEuroBase: Number(totalEur.toFixed(2)),
      defaultCurrency: curr,
    };
  }, [applicant]);

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  // Step 01 State
  const [refundDate, setRefundDate] = useState(todayStr);
  const [percentage, setPercentage] = useState('80');
  const [currency, setCurrency] = useState('BDT');
  const [manualMarketValue, setManualMarketValue] = useState('');
  const [refundMethod, setRefundMethod] = useState('BANK');
  const [authorizedSignatureImage, setAuthorizedSignatureImage] = useState('');
  const [showImagePicker, setShowImagePicker] = useState(false);

  // Step 02 Method-Specific State
  // A. Bank Transfer
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [swiftCode, setSwiftCode] = useState('');
  const [transferDate, setTransferDate] = useState(todayStr);

  // B. Cheque
  const [chequeBankName, setChequeBankName] = useState('');
  const [chequePayeeName, setChequePayeeName] = useState('');
  const [chequeNumber, setChequeNumber] = useState('');
  const [chequeBranchName, setChequeBranchName] = useState('');
  const [chequeIssueDate, setChequeIssueDate] = useState(todayStr);
  const [chequeAmount, setChequeAmount] = useState('');

  // C. Cash
  const [cashPayeeName, setCashPayeeName] = useState('');
  const [cashPayeeRelationship, setCashPayeeRelationship] = useState('Self');
  const [cashAmount, setCashAmount] = useState('');
  const [cashIssueDate, setCashIssueDate] = useState(todayStr);

  // D. Western Union
  const [wuTransferService, setWuTransferService] = useState('Western Union');
  const [wuReceiverName, setWuReceiverName] = useState('');
  const [wuIdType, setWuIdType] = useState('Passport');
  const [wuTrackingNumber, setWuTrackingNumber] = useState('');
  const [wuTransactionDate, setWuTransactionDate] = useState(todayStr);
  const [wuAmountReceived, setWuAmountReceived] = useState('');

  const [reason, setReason] = useState('');

  // Pre-fill defaults when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const rbd = applicant?.refund_bank_detail || {};
    const appName = applicant?.full_name || '';

    setStep(1);
    setError('');
    setRefundDate(todayStr);
    setPercentage('80');
    setCurrency(defaultCurrency || 'BDT');
    setManualMarketValue('');
    setRefundMethod('BANK');
    setAuthorizedSignatureImage('');

    // Pre-fill Bank Transfer from existing refund_bank_detail if available
    setBankName(rbd.bank_name || '');
    setBranchName(rbd.branch_name || '');
    setAccountName(rbd.account_holder_name || appName);
    setAccountNumber(rbd.account_number_or_iban || '');
    setSwiftCode(rbd.routing_number || '');
    setTransferDate(todayStr);

    // Pre-fill Cheque
    setChequeBankName(rbd.bank_name || '');
    setChequePayeeName(appName);
    setChequeNumber('');
    setChequeBranchName(rbd.branch_name || '');
    setChequeIssueDate(todayStr);
    setChequeAmount('');

    // Pre-fill Cash
    setCashPayeeName(appName);
    setCashPayeeRelationship('Self');
    setCashAmount('');
    setCashIssueDate(todayStr);

    // Pre-fill Western Union
    setWuTransferService('Western Union');
    setWuReceiverName(appName);
    setWuIdType('Passport');
    setWuTrackingNumber('');
    setWuTransactionDate(todayStr);
    setWuAmountReceived('');

    setReason('');
  }, [isOpen, applicant, defaultCurrency, todayStr]);

  // Calculated Euro amount based on 2nd payment EUR * percentage
  const pctNum = Math.min(100, Math.max(0, Number(percentage) || 0));
  const calculatedEuroAmount = Number(((secondPaymentEuroBase * pctNum) / 100).toFixed(2));

  // Currency helper
  const getCurrencyName = (code) => {
    const c = currenciesList.find((item) => item.code === code);
    if (c?.name) return c.name;
    if (code === 'BDT') return 'Taka';
    if (code === 'EUR') return 'Euros';
    if (code === 'USD') return 'US Dollars';
    return code || 'Currency';
  };

  const amountInWords = useMemo(() => {
    const val = Number(manualMarketValue);
    if (!manualMarketValue || Number.isNaN(val) || val <= 0) return '';
    return `${numberToWords(val)} ${getCurrencyName(currency)} Only.`;
  }, [manualMarketValue, currency, currenciesList]);

  // Quick inline signature/seal options from System Settings -> Company Logo & Brand Variations
  const resolveUrl = (img) => {
    if (!img || typeof img !== 'string') return '';
    const trimmed = img.trim();
    if (!trimmed) return '';
    return trimmed.startsWith('http') || trimmed.startsWith('data:') || trimmed.startsWith('/')
      ? trimmed
      : `https://res.cloudinary.com/prfvuhln/${trimmed}`;
  };

  const quickSignatureOptions = useMemo(() => {
    const items = [];
    if (companyInfo?.company_signature) {
      items.push({
        id: 'core-sig',
        label: 'Official Signature',
        url: resolveUrl(companyInfo.company_signature),
      });
    }
    if (companyInfo?.company_logo) {
      items.push({
        id: 'core-logo',
        label: 'Company Seal / Logo',
        url: resolveUrl(companyInfo.company_logo),
      });
    }
    (Array.isArray(companyLogosList) ? companyLogosList : []).forEach((l) => {
      if (l?.image) {
        items.push({
          id: `var-${l.id}`,
          label: l.title || `Brand #${l.serial_number ?? l.id}`,
          url: resolveUrl(l.image),
        });
      }
    });
    return items.slice(0, 3);
  }, [companyInfo, companyLogosList]);

  const handleNextToStep2 = () => {
    setError('');
    if (!refundDate) {
      setError('Please select a Refund Date.');
      return;
    }
    if (percentage === '' || Number(percentage) <= 0 || Number(percentage) > 100) {
      setError('Please enter a valid refund percentage between 1 and 100.');
      return;
    }
    if (!manualMarketValue || Number(manualMarketValue) <= 0) {
      setError('Please enter the Current Market Value (manual refund amount).');
      return;
    }

    // Sync default dates and amounts into Step 02 fields if empty
    setTransferDate((prev) => prev || refundDate);
    setChequeIssueDate((prev) => prev || refundDate);
    setCashIssueDate((prev) => prev || refundDate);
    setWuTransactionDate((prev) => prev || refundDate);

    setChequeAmount((prev) => prev || String(manualMarketValue));
    setCashAmount((prev) => prev || String(manualMarketValue));
    setWuAmountReceived((prev) => prev || String(manualMarketValue));

    setStep(2);
  };

  const handleFinalSubmit = () => {
    setError('');

    let methodDetails = {};
    if (refundMethod === 'BANK') {
      if (!bankName.trim() || !branchName.trim() || !accountName.trim() || !accountNumber.trim()) {
        setError('Please fill in Bank Name, Branch Name, Account Name, and Account Number.');
        return;
      }
      methodDetails = {
        bank_name: bankName.trim(),
        branch_name: branchName.trim(),
        account_name: accountName.trim(),
        account_number: accountNumber.trim(),
        swift_code: swiftCode.trim(),
        transfer_date: transferDate || refundDate,
      };
    } else if (refundMethod === 'CHEQUE') {
      if (!chequeBankName.trim() || !chequePayeeName.trim() || !chequeNumber.trim() || !chequeBranchName.trim()) {
        setError('Please fill in Bank Name, Cheque Payee Name, Cheque Number, and Cheque Branch Name.');
        return;
      }
      methodDetails = {
        bank_name: chequeBankName.trim(),
        cheque_payee_name: chequePayeeName.trim(),
        cheque_number: chequeNumber.trim(),
        cheque_branch_name: chequeBranchName.trim(),
        cheque_issue_date: chequeIssueDate || refundDate,
        cheque_amount: chequeAmount || manualMarketValue,
      };
    } else if (refundMethod === 'CASH') {
      if (!cashPayeeName.trim() || !cashPayeeRelationship.trim()) {
        setError('Please fill in Payee Name and Payee Relationship.');
        return;
      }
      methodDetails = {
        payee_name: cashPayeeName.trim(),
        payee_relationship: cashPayeeRelationship,
        cash_amount: cashAmount || manualMarketValue,
        cash_issue_date: cashIssueDate || refundDate,
      };
    } else if (refundMethod === 'WESTERN_UNION') {
      if (!wuReceiverName.trim() || !wuTrackingNumber.trim()) {
        setError('Please fill in Receiver Name and Tracking / MTCN Number.');
        return;
      }
      methodDetails = {
        transfer_service: wuTransferService.trim() || 'Western Union',
        receiver_name: wuReceiverName.trim(),
        receiver_id_type: wuIdType.trim() || 'Passport',
        tracking_mtcn_number: wuTrackingNumber.trim(),
        transaction_date: wuTransactionDate || refundDate,
        amount_received: wuAmountReceived || manualMarketValue,
      };
    }

    const payload = {
      refund_date: refundDate,
      refund_percentage: Number(pctNum.toFixed(2)),
      currency: currency || 'BDT',
      refund_amount: Number(Number(manualMarketValue).toFixed(2)),
      euro_amount: calculatedEuroAmount,
      refund_method: refundMethod,
      authorized_signature_image: authorizedSignatureImage || '',
      method_details: methodDetails,
      reason: reason.trim(),
    };

    onSubmit(payload);
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/55 backdrop-blur-xs z-[9999] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Top Header & Stepper */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h3 className="font-black text-slate-900 text-base sm:text-lg tracking-wide uppercase">
              Automated Refund Receipt Management System
            </h3>
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  step === 1
                    ? 'bg-[#1b3b6f] text-white shadow-xs'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}
              >
                Step 01 • Refund Parameters &amp; Method
              </button>
              <span className="w-6 h-[2px] bg-slate-300" />
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  step === 2
                    ? 'bg-[#1b3b6f] text-white shadow-xs'
                    : 'bg-slate-200/80 text-slate-500'
                }`}
              >
                Step 02 • Method Required Fields
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
            title="Close"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {step === 1 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* LEFT PANEL: REFUND PARAMETERS */}
              <div className="lg:col-span-6 border border-[#1b3b6f]/25 rounded-xl p-4 sm:p-5 bg-white space-y-5 relative">
                <div className="text-[11px] font-black uppercase tracking-widest text-[#1b3b6f] border-b border-slate-100 pb-2">
                  Refund Parameters
                </div>

                {/* 1. Refund Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    1. Refund Date <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div className="p-2 bg-[#1b3b6f]/10 text-[#1b3b6f] rounded-lg shrink-0">
                      <CalendarDaysIcon className="w-5 h-5" />
                    </div>
                    <input
                      type="date"
                      value={refundDate}
                      onChange={(e) => setRefundDate(e.target.value)}
                      className="flex-1 bg-white px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                {/* 2. Second Payment Amount - Automatic + Percentage */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-800">
                        2. Second Payment Amount – Automatic
                      </label>
                      <p className="text-[10.5px] text-slate-500">
                        Sourced automatically from applicant's 2nd payment (€{secondPaymentEuroBase.toLocaleString('en-IN', { minimumFractionDigits: 2 })})
                      </p>
                    </div>
                    <div className="flex items-center bg-slate-100 border border-slate-300 rounded-lg px-2 py-1 shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={percentage}
                        onChange={(e) => setPercentage(e.target.value)}
                        className="w-12 bg-transparent text-right text-sm font-black text-slate-900 focus:outline-none font-mono"
                      />
                      <span className="text-xs font-black text-slate-600 ml-1">%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-slate-100 border border-slate-200 rounded-xl px-4 py-3">
                    <span className="text-base font-black text-[#0f2547] font-mono tabular-nums">
                      EUR {calculatedEuroAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full"
                      title="Automatically calculated from 2nd payment Euro amount × percentage"
                    >
                      <InformationCircleIcon className="w-3.5 h-3.5" />
                      Auto ({pctNum}%)
                    </span>
                  </div>
                </div>

                {/* 3. Current Market Value - Manual Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    3. Current Market Value – Manual Input <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-28 px-3 py-2.5 bg-slate-100 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    >
                      {currenciesList.length > 0 ? (
                        currenciesList.map((c) => (
                          <option key={c.id || c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="BDT">BDT</option>
                          <option value="EUR">EUR</option>
                          <option value="USD">USD</option>
                          <option value="SAR">SAR</option>
                        </>
                      )}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={manualMarketValue}
                      onChange={(e) => setManualMarketValue(e.target.value)}
                      placeholder="e.g. 315000.00"
                      className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  {/* Amount in Words */}
                  <div className="mt-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-700">
                    <span className="font-bold text-slate-800">Amount in Words: </span>
                    <span className="italic font-medium text-slate-600">
                      {amountInWords || 'Enter current market value above...'}
                    </span>
                  </div>
                </div>
              </div>

              {/* RIGHT PANEL: SELECTIONS & CLIENT DATA */}
              <div className="lg:col-span-6 border border-[#1b3b6f]/25 rounded-xl p-4 sm:p-5 bg-white space-y-5">
                <div className="text-[11px] font-black uppercase tracking-widest text-[#1b3b6f] border-b border-slate-100 pb-2">
                  Selections &amp; Client Data
                </div>

                {/* 4. Refund Payment Method Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    4. Refund Payment Method Selection <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PAYMENT_METHODS.map((m) => {
                      const Icon = m.icon;
                      const isSelected = refundMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setRefundMethod(m.id)}
                          className={`p-3 rounded-xl border-2 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#1b3b6f] bg-blue-50/80 text-[#0f2547] shadow-sm ring-2 ring-blue-500/20'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className={`w-6 h-6 ${isSelected ? 'text-[#1b3b6f]' : 'text-amber-600'}`} />
                          <span className="text-[11px] font-bold leading-tight">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. Authorized Signature & Company Seal Selection */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="block text-xs font-bold text-slate-800">
                      5. Authorized Signature &amp; Company Seal Selection
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowImagePicker(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <PhotoIcon className="w-3.5 h-3.5" />
                      Browse All
                    </button>
                  </div>

                  {quickSignatureOptions.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2.5">
                      {quickSignatureOptions.map((opt) => {
                        const isSelected = authorizedSignatureImage === opt.url;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setAuthorizedSignatureImage(isSelected ? '' : opt.url)
                            }
                            className={`p-2 rounded-xl border-2 text-center transition-all flex flex-col items-center gap-1.5 cursor-pointer relative ${
                              isSelected
                                ? 'border-[#1b3b6f] bg-blue-50/60 ring-2 ring-blue-500/20'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            {isSelected && (
                              <CheckCircleIcon className="w-4 h-4 text-[#1b3b6f] absolute top-1.5 right-1.5" />
                            )}
                            <div className="h-12 w-full bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-center p-1 overflow-hidden">
                              <img
                                src={opt.url}
                                alt={opt.label}
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                            <span className="text-[10px] font-bold text-slate-700 line-clamp-1">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-[11px] text-slate-500 text-center">
                      Click "Browse All" to pick a signature or company seal from System Settings.
                    </div>
                  )}

                  {authorizedSignatureImage && (
                    <div className="mt-2 flex items-center justify-between bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-1.5 text-[11px]">
                      <span className="text-emerald-800 font-semibold flex items-center gap-1.5">
                        <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
                        Signature / Seal image selected
                      </span>
                      <button
                        type="button"
                        onClick={() => setAuthorizedSignatureImage('')}
                        className="text-red-600 font-bold hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* STEP 02: PAYMENT METHOD WISE REQUIRED INPUT FIELDS */
            <div className="space-y-4">
              {/* Compact Step 01 Summary Strip */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-slate-500 font-semibold">Refund Date: </span>
                  <strong className="font-mono text-slate-900">{refundDate}</strong>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">Euro ({pctNum}%): </span>
                  <strong className="font-mono text-blue-900">
                    € {calculatedEuroAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">Market Value: </span>
                  <strong className="font-mono text-emerald-800">
                    {currency} {Number(manualMarketValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </strong>
                </div>
                <div>
                  <span className="px-2.5 py-1 rounded-full bg-[#1b3b6f] text-white text-[11px] font-bold uppercase">
                    {PAYMENT_METHODS.find((m) => m.id === refundMethod)?.label}
                  </span>
                </div>
              </div>

              {/* A. BANK TRANSFER INFORMATION */}
              {refundMethod === 'BANK' && (
                <div className="border-2 border-[#c9972c]/60 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-[#1b3b6f] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
                    A. Bank Transfer Information
                  </div>
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Bank Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="e.g. Dutch-Bangla Bank Ltd."
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Branch Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={branchName}
                        onChange={(e) => setBranchName(e.target.value)}
                        placeholder="e.g. Motijheel Branch"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Account Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="Account holder full name"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Account Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="Account Number / IBAN"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        SWIFT Code
                      </label>
                      <input
                        type="text"
                        value={swiftCode}
                        onChange={(e) => setSwiftCode(e.target.value)}
                        placeholder="e.g. DBBLBDDH"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Transfer Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={transferDate}
                        onChange={(e) => setTransferDate(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* B. CHEQUE INFORMATION */}
              {refundMethod === 'CHEQUE' && (
                <div className="border-2 border-[#c9972c]/60 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-[#1b3b6f] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
                    B. Cheque Information
                  </div>
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Bank Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={chequeBankName}
                        onChange={(e) => setChequeBankName(e.target.value)}
                        placeholder="Issuing bank name"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Cheque Payee Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={chequePayeeName}
                        onChange={(e) => setChequePayeeName(e.target.value)}
                        placeholder="Name printed on cheque"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Cheque Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={chequeNumber}
                        onChange={(e) => setChequeNumber(e.target.value)}
                        placeholder="e.g. CHQ-904821"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Cheque Branch Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={chequeBranchName}
                        onChange={(e) => setChequeBranchName(e.target.value)}
                        placeholder="Issuing branch name"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Cheque Issue Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={chequeIssueDate}
                        onChange={(e) => setChequeIssueDate(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Cheque Amount ({currency}) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={chequeAmount}
                        onChange={(e) => setChequeAmount(e.target.value)}
                        placeholder="Cheque amount"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* C. CASH INFORMATION */}
              {refundMethod === 'CASH' && (
                <div className="border-2 border-[#c9972c]/60 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-[#1b3b6f] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
                    C. Cash Information
                  </div>
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Payee Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={cashPayeeName}
                        onChange={(e) => setCashPayeeName(e.target.value)}
                        placeholder="Full name of cash recipient"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Payee Relationship <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={cashPayeeRelationship}
                        onChange={(e) => setCashPayeeRelationship(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      >
                        {PAYEE_RELATIONSHIPS.map((rel) => (
                          <option key={rel} value={rel}>
                            {rel}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-400 mt-1">
                        (Self / Father / Mother / Brother / Sister / Wife)
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Cash Amount ({currency}) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={cashAmount}
                        onChange={(e) => setCashAmount(e.target.value)}
                        placeholder="Cash amount"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Cash Issue Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={cashIssueDate}
                        onChange={(e) => setCashIssueDate(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* D. WESTERN UNION INFORMATION */}
              {refundMethod === 'WESTERN_UNION' && (
                <div className="border-2 border-[#c9972c]/60 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-[#1b3b6f] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
                    D. Western Union Information
                  </div>
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Transfer Service (Western Union) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={wuTransferService}
                        onChange={(e) => setWuTransferService(e.target.value)}
                        placeholder="Western Union"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Receiver Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={wuReceiverName}
                        onChange={(e) => setWuReceiverName(e.target.value)}
                        placeholder="Receiver full name"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Receiver Identification Type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={wuIdType}
                        onChange={(e) => setWuIdType(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      >
                        {ID_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Tracking / MTCN Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={wuTrackingNumber}
                        onChange={(e) => setWuTrackingNumber(e.target.value)}
                        placeholder="10-digit MTCN / Tracking No."
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Transaction Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={wuTransactionDate}
                        onChange={(e) => setWuTransactionDate(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Amount Received ({currency}) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={wuAmountReceived}
                        onChange={(e) => setWuAmountReceived(e.target.value)}
                        placeholder="Amount received"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Optional Reason / Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Reason / Remarks (Optional)
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Visa rejection refund"
                  rows={2}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              ⚠ {error}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleNextToStep2}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-md transition-colors cursor-pointer"
              >
                Save &amp; Next to Step 02
                <ArrowRightIcon className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <ArrowLeftIcon className="w-4 h-4" />
                Back to Step 01
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Generating Refund...
                  </>
                ) : (
                  <>
                    <CheckCircleIcon className="w-4 h-4" />
                    Generate Refund Receipt
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Full Brand Image Picker Modal (System Settings -> Company Logo & Brand Variations) */}
      <BrandImagePickerModal
        isOpen={showImagePicker}
        onClose={() => setShowImagePicker(false)}
        selectedUrl={authorizedSignatureImage}
        onSelect={setAuthorizedSignatureImage}
        companyInfo={companyInfo}
        companyLogos={companyLogosList}
      />
    </div>,
    document.body
  );
}
