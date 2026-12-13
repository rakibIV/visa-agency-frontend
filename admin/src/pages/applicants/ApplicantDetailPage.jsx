import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import {
  ArrowLeftIcon,
  UserIcon,
  CreditCardIcon,
  ArrowPathRoundedSquareIcon,
  DocumentIcon,
  DocumentTextIcon,
  MapPinIcon,
  BanknotesIcon,
  PlusIcon,
  PrinterIcon,
  PencilSquareIcon,
  TrashIcon,
  ArrowDownTrayIcon,
  EnvelopeIcon,
  ClockIcon,
  DocumentCheckIcon,
  EyeIcon,
  CheckCircleIcon,
  PhotoIcon,
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
} from '@heroicons/react/24/outline';
import api from '../../api/client';
import AgreementPrintView from './AgreementPrintView';
import ReceiptPrintView from './ReceiptPrintView';
import PaymentReceiptViewer from './PaymentReceiptViewer';
import BrandImagePickerModal from './BrandImagePickerModal';
import RefundPrintView from './RefundPrintView';
import RefundReceiptViewer from './RefundReceiptViewer';
import RefundWizardModal from './RefundWizardModal';

import FormModal from '../../components/common/FormModal';
import CrudTable from '../../components/common/CrudTable';
import ActionMenu from '../../components/common/ActionMenu';
import toast from 'react-hot-toast';
import { parseApiError } from '../../utils/errorParser';

export default function ApplicantDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'general');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showPrintView, setShowPrintView] = useState(false);
  const [showReceiptPrintView, setShowReceiptPrintView] = useState(false);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState(null);
  const [activePreviewPaymentId, setActivePreviewPaymentId] = useState(null);
  const [showRefundPrintView, setShowRefundPrintView] = useState(false);
  const [selectedRefundForPrint, setSelectedRefundForPrint] = useState(null);
  const [activePreviewRefundId, setActivePreviewRefundId] = useState(null);
  const [printType, setPrintType] = useState('all'); // 'all', 'form', 'tc', 'clauses'
  const [showBengali, setShowBengali] = useState(false);
  const [selectedAgreementDoc, setSelectedAgreementDoc] = useState('all');
  const [agreementPreviewScale, setAgreementPreviewScale] = useState(() => {
    if (typeof window === 'undefined') return 0.75;
    if (window.innerWidth < 640) return 0.42;
    if (window.innerWidth < 1024) return 0.62;
    return 0.75;
  });
  const [editPaymentId, setEditPaymentId] = useState(null);

  // Agreement Print Customization: Reference No and Date (Static frontend fields for generous templates)
  const [agreementRefNo, setAgreementRefNo] = useState('');
  const [agreementDate, setAgreementDate] = useState('');

  // activeRefNo is purely static from user input - blank by default, not fetched from backend
  const activeRefNo = agreementRefNo;
  // activeDate defaults to current date if not inputted; if inputted, uses user inputted date
  const activeDate = agreementDate.trim() !== '' ? agreementDate : new Date().toLocaleDateString('en-GB');

  // Status Log Edit State
  const [showStatusLogEditModal, setShowStatusLogEditModal] = useState(false);
  const [editStatusLogId, setEditStatusLogId] = useState(null);
  const [editStatusLogDate, setEditStatusLogDate] = useState('');
  const [editStatusLogRemarks, setEditStatusLogRemarks] = useState('');
  const [editStatusLogNewStatus, setEditStatusLogNewStatus] = useState('');

  // Fetch all statuses for status dropdowns
  const { data: statusesList } = useQuery({
    queryKey: ['application-statuses', 'v2'],
    queryFn: () => api.get('/application-statuses/').then(r => r.data.results ?? r.data),
    staleTime: 1000 * 60 * 15,
  });

  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState('');
  const [currency, setCurrency] = useState('BDT');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [manualExchangeRate, setManualExchangeRate] = useState('');
  const [euroAmount, setEuroAmount] = useState('');
  const [preferredRefundMethod, setPreferredRefundMethod] = useState('BANK');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [reference, setReference] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [importantNote, setImportantNote] = useState('');
  const [countdownDays, setCountdownDays] = useState('');
  const [authorizedSignatureImage, setAuthorizedSignatureImage] = useState('');
  const [showSignatureImagePicker, setShowSignatureImagePicker] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  // Refund Form State
  const [refundAmount, setRefundAmount] = useState('');
  const [refundMethod, setRefundMethod] = useState('bank');
  const [refundRemarks, setRefundRemarks] = useState('');

  // Refund Destination Form State
  const [destMethod, setDestMethod] = useState('BANK');
  const [destHolder, setDestHolder] = useState('');
  const [destBank, setDestBank] = useState('');
  const [destBranch, setDestBranch] = useState('');
  const [destAccount, setDestAccount] = useState('');
  const [destRouting, setDestRouting] = useState('');
  const [destMobile, setDestMobile] = useState('');

  // Fetch applicant details
  const { data: applicant, isLoading, isError } = useQuery({
    queryKey: ['applicant', id],
    queryFn: () => api.get(`/applicants/${id}/`).then((r) => r.data),
    staleTime: 1000 * 60 * 5,
  });

  // Fetch status logs history for this applicant
  const { data: statusLogs } = useQuery({
    queryKey: ['applicant-status-history', id],
    queryFn: () => api.get(`/applicants/${id}/status-history/`).then(r => r.data.results ?? r.data),
    staleTime: 1000 * 60 * 2,
    enabled: activeTab === 'status_logs' || activeTab === 'general',
  });

  // Fetch preset important notes for payment creation
  const { data: importantNotePresets } = useQuery({
    queryKey: ['important-notes-presets'],
    queryFn: () => api.get('/important-notes/').then(r => r.data.results ?? r.data),
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (applicant?.refund_bank_detail && Object.keys(applicant.refund_bank_detail).length > 0) {
      const rbd = applicant.refund_bank_detail;
      setDestMethod(rbd.notes || 'BANK');
      setDestHolder(rbd.account_holder_name || '');
      setDestBank(rbd.bank_name || '');
      setDestBranch(rbd.branch_name || '');
      setDestAccount(rbd.account_number_or_iban || '');
      setDestRouting(rbd.routing_number || '');
      setDestMobile(rbd.mobile_number || '');
    } else {
      setDestMethod('BANK');
      setDestHolder('');
      setDestBank('');
      setDestBranch('');
      setDestAccount('');
      setDestRouting('');
      setDestMobile('');
    }
  }, [applicant]);


  // Fetch agreement templates for printing
  const { data: templates } = useQuery({
    queryKey: ['agreement-templates'],
    queryFn: () => api.get('/agreement-templates/', { params: { page_size: 100 } }).then((r) => r.data.results ?? r.data),
    staleTime: 1000 * 60 * 30,
  });

  // Fetch company info for printing
  const { data: companyInfo } = useQuery({
    queryKey: ['company-info'],
    queryFn: () => api.get('/companies/').then((r) => r.data.results?.[0] ?? r.data?.[0]),
    staleTime: 1000 * 60 * 5,
  });

  // Fetch company logo & brand variations from System Settings
  const { data: companyLogosList } = useQuery({
    queryKey: ['company-logos-list'],
    queryFn: () => api.get('/company-logos/').then((r) => r.data.results ?? r.data).catch(() => []),
    staleTime: 1000 * 60 * 5,
  });

  // Mutation for updating applicant profile (preferred refund method only)
  const updateProfileMutation = useMutation({
    mutationFn: (profileData) =>
      api.patch(`/applicants/${id}/`, { profile: profileData }),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
    },
    onError: (err) => {
      console.error('Profile update error:', err?.response?.data || err.message);
    },
  });

  // Mutation for toggling status change email setting
  const toggleStatusEmailMutation = useMutation({
    mutationFn: (newValue) => api.patch(`/applicants/${id}/`, { send_email_on_status_change: newValue }),
    onMutate: async (newValue) => {
      await queryClient.cancelQueries({ queryKey: ['applicant', id] });
      const previousApplicant = queryClient.getQueryData(['applicant', id]);
      queryClient.setQueryData(['applicant', id], (old) => old ? { ...old, send_email_on_status_change: newValue } : old);
      return { previousApplicant };
    },
    onSuccess: (res, newValue) => {
      queryClient.setQueryData(['applicant', id], (old) => old ? { ...old, send_email_on_status_change: newValue } : old);
      toast.success(newValue ? 'Status update email notifications TURNED ON!' : 'Status update email notifications TURNED OFF!');
    },
    onError: (err, newValue, context) => {
      if (context?.previousApplicant) {
        queryClient.setQueryData(['applicant', id], context.previousApplicant);
      }
      toast.error('Failed to update email setting: ' + (err.response?.data?.detail || err.message));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['applicant', id] });
    }
  });

  const { data: countriesData } = useQuery({
    queryKey: ['countries-list'],
    queryFn: () => api.get('/countries/?limit=100').then(r => r.data.results ?? r.data),
  });
  const countryOptions = (countriesData || []).map(c => ({ label: c.name, value: c.id }));

  const { data: currenciesData } = useQuery({
    queryKey: ['config-currencies'],
    queryFn: () => api.get('/currencies/').then(r => r.data),
  });
  const currenciesList = currenciesData?.results ?? currenciesData ?? [];
  const getCurrencySymbol = (code) => {
    const curr = currenciesList.find(c => c.code === code);
    return curr?.symbol || code || '৳';
  };



  // Mutation for adding payment
  const addPaymentMutation = useMutation({
    mutationFn: (newPayment) => api.post(`/applicants/${id}/payments/`, newPayment),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      setShowPaymentModal(false);
      setPaymentAmount('');
      setPaymentRemarks('');
      setReference('');
      setReceiptNumber('');
      setAuthorizedSignatureImage('');
      setPaymentError(null);
    },
    onError: (err) => {
      setPaymentError(parseApiError(err));
    },
  });

  const editPaymentMutation = useMutation({
    mutationFn: (updatedPayment) => api.patch(`/applicants/${id}/payments/${editPaymentId}/`, updatedPayment),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      setShowPaymentModal(false);
      setPaymentAmount('');
      setPaymentRemarks('');
      setReference('');
      setReceiptNumber('');
      setAuthorizedSignatureImage('');
      setPaymentError(null);
      setEditPaymentId(null);
      toast.success('Payment updated successfully!');
    },
    onError: (err) => {
      setPaymentError(parseApiError(err));
    },
  });

  const { data: companies } = useQuery({
    queryKey: ['company-settings'],
    queryFn: () => api.get('/companies/').then(r => r.data.results)
  });
  const company = companies?.[0];
  const useManualExchangeRate = company?.use_manual_exchange_rate;

  const handleOpenAddPayment = () => {
    console.log('[ApplicantDetailPage] handleOpenAddPayment triggered');
    try {
      setEditPaymentId(null);
      setPaymentAmount('');
      setPaymentRemarks('');
      setReference('');
      setReceiptNumber('');
      setManualExchangeRate('');
      setEuroAmount('');
      setAuthorizedSignatureImage('');
      setPaymentError(null);
      const presetsList = Array.isArray(importantNotePresets)
        ? importantNotePresets
        : (importantNotePresets?.results && Array.isArray(importantNotePresets.results))
          ? importantNotePresets.results
          : [];
      const defaultPreset = presetsList.find(n => n.is_default) || presetsList[0];
      const noteToSet = defaultPreset?.content || companyInfo?.money_receipt_important_note || "If the Visa Application has been officially submitted but the visa is not approved, and the candidate's overseas assignment is not completed within timeframe, refund shall be processed as per signed agreement clauses upon written request.";
      setImportantNote(noteToSet);
      setShowPaymentModal(true);
      console.log('[ApplicantDetailPage] showPaymentModal set to TRUE');
    } catch (err) {
      console.error('[ApplicantDetailPage] Error in handleOpenAddPayment:', err);
    }
  };

  const handleEditPayment = (payment) => {
    console.log('[ApplicantDetailPage] handleEditPayment triggered with payment:', payment);
    try {
      setEditPaymentId(payment.id);
      setPaymentAmount(payment.amount || '');
      setPaymentMethod(payment.payment_method || 'CASH');
      setCurrency(payment.currency || 'BDT');
      const rateVal = payment.exchange_rate ? Number(payment.exchange_rate) : 0;
      const amtVal = payment.amount ? Number(payment.amount) : 0;
      const eurVal = payment.euro_amount ? Number(payment.euro_amount) : 0;
      let displayEuro = '';
      if (eurVal > 0) {
        displayEuro = String(eurVal);
      } else if (amtVal > 0 && rateVal > 0) {
        displayEuro = (rateVal > 1 ? amtVal / rateVal : amtVal * rateVal).toFixed(2);
      }
      setEuroAmount(displayEuro);

      const displayRate = (rateVal > 0 && payment.currency !== 'EUR')
        ? (rateVal < 1 ? (1 / rateVal).toFixed(4) : String(rateVal))
        : '';
      setManualExchangeRate(displayRate);
      setPaymentDate(payment.payment_date || new Date().toISOString().split('T')[0]);
      setPaymentRemarks(payment.note || payment.remarks || '');
      setReference(payment.reference || '');
      setReceiptNumber(payment.receipt_number || '');
      setImportantNote(payment.important_note || companyInfo?.money_receipt_important_note || "If the Visa Application has been officially submitted but the visa is not approved, and the candidate's overseas assignment is not completed within timeframe, refund shall be processed as per signed agreement clauses upon written request.");
      setCountdownDays(payment.countdown_days || '');
      setAuthorizedSignatureImage(payment.authorized_signature_image || '');
      setShowPaymentModal(true);
      console.log('[ApplicantDetailPage] handleEditPayment set showPaymentModal to TRUE');
    } catch (err) {
      console.error('[ApplicantDetailPage] Error in handleEditPayment:', err);
    }
  };

  // Mutation for adding/updating refund bank details
  const updateBankDetailsMutation = useMutation({
    mutationFn: (bankDetails) => api.post(`/applicants/${id}/refund-bank-detail/`, bankDetails),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      toast.success('Refund Destination Details saved successfully!');
    },
    onError: (err) => {
      toast.error('Failed to save refund destination details: ' + (err.response?.data?.detail || err.message));
    }
  });

  const deletePaymentMutation = useMutation({
    mutationFn: (paymentId) => api.delete(`/applicants/${id}/payments/${paymentId}/`),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      toast.success('Payment log deleted successfully!');
    },
    onError: (err) => {
      toast.error('Failed to delete payment log: ' + (err.response?.data?.detail || err.message));
    }
  });

  const deleteStatusLogMutation = useMutation({
    mutationFn: (logId) => api.delete(`/applicants/${id}/status-history/${logId}/`),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant-status-history', id]);
      queryClient.invalidateQueries(['applicant', id]);
      toast.success('Status log entry deleted successfully!');
    },
    onError: (err) => {
      toast.error('Failed to delete status log: ' + (err.response?.data?.detail || err.message));
    }
  });

  const updateStatusLogMutation = useMutation({
    mutationFn: ({ logId, data }) => api.patch(`/applicants/${id}/status-history/${logId}/`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant-status-history', id]);
      queryClient.invalidateQueries(['applicant', id]);
      queryClient.invalidateQueries(['applicants']);
      queryClient.invalidateQueries(['applicants-status-update']);
      toast.success('Status log entry updated successfully!');
      setShowStatusLogEditModal(false);
    },
    onError: (err) => {
      toast.error('Failed to update status log: ' + (err.response?.data?.detail || err.message));
    }
  });

  // Mutation for generating refund
  const generateRefundMutation = useMutation({
    mutationFn: (newRefund) => api.post(`/applicants/${id}/refunds/`, newRefund),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      setShowRefundModal(false);
      setRefundRemarks('');
      toast.success('Refund record generated successfully!');
    },
    onError: (err) => {
      toast.error('Failed to generate refund: ' + (err.response?.data?.detail || err.response?.data?.status || err.message));
    }
  });

  const markRefundPaidMutation = useMutation({
    mutationFn: (refundId) => api.post(`/applicants/${id}/refunds/${refundId}/mark_as_paid/`),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      toast.success('Refund marked as paid!');
    },
    onError: (err) => {
      toast.error('Failed to mark refund as paid: ' + (err.response?.data?.detail || err.message));
    }
  });

  const deleteRefundMutation = useMutation({
    mutationFn: (refundId) => api.delete(`/applicants/${id}/refunds/${refundId}/`),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      toast.success('Refund deleted successfully!');
    },
    onError: (err) => {
      toast.error('Failed to delete refund: ' + (err.response?.data?.detail || err.message));
    }
  });

  const cancelRefundMutation = useMutation({
    mutationFn: ({ refundId, reason }) =>
      api.post(`/applicants/${id}/refunds/${refundId}/cancel/`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries(['applicant', id]);
      toast.success('Refund cancelled/voided. You can now issue a new refund.');
    },
    onError: (err) => {
      toast.error('Failed to cancel refund: ' + (err.response?.data?.detail || err.message));
    }
  });

  const deleteApplicantMutation = useMutation({
    mutationFn: () => api.delete(`/applicants/${id}/`),
    onSuccess: () => {
      navigate('/applicants');
    },
    onError: (err) => {
      toast.error('Failed to delete applicant: ' + (err.response?.data?.detail || err.message));
    }
  });

  const resetApplicantMutation = useMutation({
    mutationFn: () => api.post(`/applicants/${id}/reset/`),
    onSuccess: () => {
      toast.success('Applicant profile reset successfully! Financials & agreements cleared.');
      queryClient.removeQueries();
      queryClient.invalidateQueries();
      setTimeout(() => {
        window.location.reload();
      }, 300);
    },
    onError: (err) => {
      toast.error('Failed to reset applicant profile: ' + (err.response?.data?.detail || err.message));
    }
  });


  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-700 rounded-full animate-spin" />
        <p className="text-slate-400 text-sm mt-3">Loading details...</p>
      </div>
    );
  }

  if (isError || !applicant) {
    return (
      <div className="text-center py-20 text-red-500 font-medium">
        Failed to load applicant details.
      </div>
    );
  }

  const handlePrint = (type) => {
    setPrintType(type);
    setShowPrintView(true);
  };

  const handlePrintReceipt = (payment) => {
    setSelectedPaymentForReceipt(payment);
    setActivePreviewPaymentId(payment?.id || null);
    setShowReceiptPrintView(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200';
      case 'rejected': return 'bg-red-100 text-red-600 ring-1 ring-red-200';
      case 'processing': return 'bg-blue-100 text-blue-700 ring-1 ring-blue-200';
      default: return 'bg-yellow-100 text-yellow-700 ring-1 ring-yellow-200';
    }
  };

  // Calculate next installment type globally for the payment modal
  const existingPayments = applicant.payments || [];
  const hasInitial = existingPayments.some(p => p.installment_type === 'INITIAL');
  const hasSecond = existingPayments.some(p => p.installment_type === 'SECOND');
  const hasThird = existingPayments.some(p => p.installment_type === 'THIRD');
  const paymentPlan = applicant.payment_plan_installments || 2;

  let nextInstallmentType = 'INITIAL';
  let nextInstallmentLabel = 'Initial Payment';
  let isPaymentComplete = false;

  if (!hasInitial) {
    nextInstallmentType = 'INITIAL'; nextInstallmentLabel = 'Initial Payment';
  } else if (!hasSecond) {
    nextInstallmentType = 'SECOND'; nextInstallmentLabel = 'Second Installment';
  } else if (paymentPlan >= 3 && !hasThird) {
    nextInstallmentType = 'THIRD'; nextInstallmentLabel = 'Third Installment';
  } else {
    isPaymentComplete = true;
  }

  const rbd = applicant.refund_bank_detail || {};
  // Simplified validation: as long as an account holder name is provided, we consider it valid enough to try. 
  // The backend will set status to BANK_INFO_MISSING if it needs more info.
  const isRefundDataValid = !!rbd.account_holder_name;

  const isRejected = applicant.status?.slug?.includes('reject') || applicant.status?.name?.toLowerCase().includes('reject') || applicant.status_name?.toLowerCase().includes('reject');

  // Keep receipt viewer synced with latest applicant.payments data
  const activeFullscreenPayment = selectedPaymentForReceipt
    ? (existingPayments.find(p => p.id === selectedPaymentForReceipt.id) || selectedPaymentForReceipt)
    : null;
  const embeddedPreviewPayment = existingPayments.length > 0
    ? (existingPayments.find(p => p.id === activePreviewPaymentId) || existingPayments[existingPayments.length - 1])
    : null;
  const paymentForPrintPortal = (showReceiptPrintView && activeFullscreenPayment)
    ? activeFullscreenPayment
    : (!showPrintView && !showRefundPrintView && activeTab === 'payments' ? embeddedPreviewPayment : null);

  // Keep refund receipt viewer synced with latest applicant.refunds data
  const existingRefunds = applicant.refunds || [];
  const activeRefund = existingRefunds.find((r) => r.refund_status !== 'cancelled') || null;
  const activeFullscreenRefund = selectedRefundForPrint
    ? (existingRefunds.find(r => r.id === selectedRefundForPrint.id) || selectedRefundForPrint)
    : null;
  const embeddedPreviewRefund = existingRefunds.length > 0
    ? (existingRefunds.find(r => r.id === activePreviewRefundId) || activeRefund || existingRefunds[existingRefunds.length - 1])
    : null;
  const refundForPrintPortal = (showRefundPrintView && activeFullscreenRefund)
    ? activeFullscreenRefund
    : (!showPrintView && !showReceiptPrintView && activeTab === 'refunds' ? embeddedPreviewRefund : null);

  return (
    <div className="space-y-6 max-w-screen-xl mx-auto w-full overflow-x-hidden sm:overflow-visible">
      {/* Screen preview overlay */}
      {showPrintView && (
        <div className="fixed inset-0 bg-white z-[999] overflow-y-auto">
          <div className="p-4 bg-slate-100 print:hidden flex flex-wrap items-center justify-between gap-3 border-b sticky top-0 z-50 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-slate-800 text-sm">🖨️ Agreement Print Preview</span>
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
                <span className="text-slate-500 font-bold">Ref No (Generous):</span>
                <input
                  type="text"
                  value={agreementRefNo}
                  onChange={(e) => setAgreementRefNo(e.target.value)}
                  placeholder="Optional (blank)"
                  className="font-mono font-bold text-slate-900 bg-transparent focus:outline-none w-32 px-1 border-b border-transparent hover:border-slate-300 focus:border-blue-500"
                  title="Edit Reference No for generous templates (blank if empty)"
                />
                <span className="text-slate-300">|</span>
                <span className="text-slate-500 font-bold">Date:</span>
                <input
                  type="text"
                  value={agreementDate}
                  onChange={(e) => setAgreementDate(e.target.value)}
                  placeholder={new Date().toLocaleDateString('en-GB')}
                  className="font-mono text-slate-700 bg-transparent focus:outline-none w-28 px-1 border-b border-transparent hover:border-slate-300 focus:border-blue-500"
                  title="Edit Agreement Date (defaults to current date if left empty)"
                />
                <button
                  type="button"
                  onClick={() => setAgreementDate(new Date().toLocaleDateString('en-GB'))}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-bold underline cursor-pointer"
                  title="Set to today's date"
                >
                  Today
                </button>
                {agreementDate && (
                  <button
                    type="button"
                    onClick={() => setAgreementDate('')}
                    className="text-[10px] text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                    title="Clear custom date (will use current date)"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-700 text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition shadow-md cursor-pointer"
              >
                <PrinterIcon className="w-5 h-5" /> Save as PDF / Print
              </button>
              <button
                onClick={() => setShowPrintView(false)}
                className="px-4 py-2 bg-slate-600 text-white rounded-lg text-sm font-semibold hover:bg-slate-700 transition cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
          </div>
          <div id="agreement-preview-content" className="p-4 flex justify-center">
            <AgreementPrintView
              applicant={applicant}
              templates={templates}
              type={printType}
              companyInfo={companyInfo}
              showBengali={showBengali}
              currenciesList={currenciesList}
              customRefNo={activeRefNo}
              customDate={activeDate}
              onRefNoChange={setAgreementRefNo}
              onDateChange={setAgreementDate}
              isEditable={true}
            />
          </div>
        </div>
      )}

      {/* Print portal: injected directly into document.body so CSS body>*:not(.print-portal) works correctly */}
      {showPrintView && createPortal(
        <div className="print-portal">
          <AgreementPrintView
            applicant={applicant}
            templates={templates}
            type={printType}
            companyInfo={companyInfo}
            showBengali={showBengali}
            currenciesList={currenciesList}
            customRefNo={activeRefNo}
            customDate={activeDate}
            isEditable={false}
          />
        </div>,
        document.body
      )}

      {/* Receipt Screen preview overlay (PDF Viewer style with smooth zoom controls) */}
      {showReceiptPrintView && activeFullscreenPayment && (
        <PaymentReceiptViewer
          applicant={applicant}
          payment={activeFullscreenPayment}
          payments={existingPayments}
          onSelectPayment={(p) => {
            setSelectedPaymentForReceipt(p);
            setActivePreviewPaymentId(p.id);
          }}
          companyInfo={companyInfo}
          currenciesList={currenciesList}
          onPrint={() => window.print()}
          onClose={() => {
            setShowReceiptPrintView(false);
            setSelectedPaymentForReceipt(null);
          }}
          isFullscreen={true}
        />
      )}

      {/* Receipt Print portal */}
      {paymentForPrintPortal && createPortal(
        <div className="print-portal">
          <ReceiptPrintView
            applicant={applicant}
            payment={paymentForPrintPortal}
            companyInfo={companyInfo}
            currenciesList={currenciesList}
          />
        </div>,
        document.body
      )}

      {/* Refund Print Screen preview overlay (PDF Viewer style with smooth zoom) */}
      {showRefundPrintView && activeFullscreenRefund && (
        <RefundReceiptViewer
          applicant={applicant}
          refund={activeFullscreenRefund}
          refunds={existingRefunds}
          onSelectRefund={(r) => {
            setSelectedRefundForPrint(r);
            setActivePreviewRefundId(r.id);
          }}
          companyInfo={companyInfo}
          currenciesList={currenciesList}
          onPrint={() => window.print()}
          onClose={() => {
            setShowRefundPrintView(false);
            setSelectedRefundForPrint(null);
          }}
          isFullscreen={true}
        />
      )}

      {/* Refund Print portal */}
      {refundForPrintPortal && createPortal(
        <div className="print-portal">
          <RefundPrintView
            applicant={applicant}
            refund={refundForPrintPortal}
            companyInfo={companyInfo}
            currenciesList={currenciesList}
          />
        </div>,
        document.body
      )}


      {/* Header / Back */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => navigate('/applicants')}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors text-sm font-semibold shrink-0"
        >
          <ArrowLeftIcon className="w-4 h-4 shrink-0" />
          Back to list
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {applicant.tags?.map(tag => (
            <span key={tag.id} className="px-3 py-1 rounded-full text-xs font-bold shrink-0" style={{ backgroundColor: tag.color ? `${tag.color}20` : '#f1f5f9', color: tag.color || '#475569' }}>
              {tag.name}
            </span>
          ))}
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase shrink-0 ${getStatusColor(applicant.status?.slug)}`}>
            {applicant.status?.name || 'Unknown'}
          </span>
          {(applicant.status?.name?.toLowerCase().includes('reject') || applicant.status?.slug?.toLowerCase().includes('reject') || applicant.status_name?.toLowerCase().includes('reject')) && (
            <button
              onClick={() => {
                if (window.confirm('⚠️ WARNING: Are you sure you want to reset this applicant profile? This will permanently DELETE all payments, money receipts, refunds, and signed agreements for this applicant, and reset their status back to the initial stage.')) {
                  resetApplicantMutation.mutate();
                }
              }}
              disabled={resetApplicantMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold shadow-md shadow-amber-500/20 transition-all text-sm disabled:opacity-50 shrink-0 cursor-pointer"
            >
              <ArrowPathRoundedSquareIcon className={`w-4 h-4 ${resetApplicantMutation.isPending ? 'animate-spin' : ''}`} />
              {resetApplicantMutation.isPending ? 'Resetting...' : 'Reset Profile'}
            </button>
          )}
          <Link to={`/applicants/${id}/edit`} className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl font-bold hover:bg-blue-100 transition-colors text-sm shrink-0">
            <PencilSquareIcon className="w-4 h-4 shrink-0" /> Edit Profile
          </Link>
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to delete this applicant? This action can be undone from the deleted applicants page.')) {
                deleteApplicantMutation.mutate();
              }
            }}
            disabled={deleteApplicantMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-xl font-bold hover:bg-red-100 transition-colors text-sm disabled:opacity-50 shrink-0"
          >
            <TrashIcon className="w-4 h-4 shrink-0" /> {deleteApplicantMutation.isPending ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

      {/* Profile Overview Card */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden border border-blue-100 shadow-sm">
            {applicant.photo ? (
              <img src={applicant.photo} alt={applicant.full_name} className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-8 h-8 text-blue-600" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-800 break-words line-clamp-2">{applicant.full_name}</h1>
            <p className="text-slate-400 font-mono text-xs font-semibold mt-1 break-all">
              App ID: {applicant.application_id || 'N/A'} | Passport: {applicant.passport_number || 'N/A'}
            </p>
            <p className="text-slate-500 text-sm mt-1 truncate">
              Visa: <span className="font-semibold text-slate-700">{applicant.visa_name || 'N/A'}</span>
              {applicant.assigned_staff_name && (
                <span className="ml-3">Agent: <span className="font-semibold text-slate-700">{applicant.assigned_staff_name}</span></span>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row md:flex-col justify-between items-start md:items-end gap-3 text-sm shrink-0">
          <div className="flex items-center gap-3 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <EnvelopeIcon className="w-4 h-4 text-blue-600" />
                Status Change Email
                {toggleStatusEmailMutation.isPending && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 font-bold ml-1 animate-pulse">
                    <ArrowPathRoundedSquareIcon className="w-3 h-3 animate-spin text-blue-600" />
                    Updating...
                  </span>
                )}
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                {(applicant.send_email_on_status_change ?? true)
                  ? 'Sends email on status update'
                  : 'No email sent on status update'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => toggleStatusEmailMutation.mutate(!(applicant.send_email_on_status_change ?? true))}
              disabled={toggleStatusEmailMutation.isPending}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                (applicant.send_email_on_status_change ?? true)
                  ? 'bg-emerald-600'
                  : 'bg-slate-300'
              } ${toggleStatusEmailMutation.isPending ? 'opacity-70 cursor-wait' : ''}`}
              title="Toggle automatic email dispatch on status change"
            >
              <span
                className={`pointer-events-none flex items-center justify-center h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  (applicant.send_email_on_status_change ?? true) ? 'translate-x-5' : 'translate-x-0'
                }`}
              >
                {toggleStatusEmailMutation.isPending && (
                  <span className="w-2.5 h-2.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                )}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap md:flex-col items-start md:items-end gap-1 text-xs text-slate-500">
            <div>
              Payment Plan: <span className="font-bold text-slate-800">{applicant.payment_plan_installments} Installments</span>
            </div>
            <div>
              Slot: <span className="font-semibold text-slate-700">{applicant.slot_month ? new Date(applicant.slot_month).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Not Assigned'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="border-b border-slate-200 overflow-x-auto whitespace-nowrap scrollbar-hide">
        <nav className="flex gap-6 pb-2 min-w-max">
          {[
            { id: 'general', label: 'General Info', icon: UserIcon },
            { id: 'addresses', label: 'Addresses', icon: MapPinIcon },
            { id: 'documents', label: 'Documents', icon: DocumentIcon },
            { id: 'payments', label: 'Payments & Receipts', icon: CreditCardIcon },
            { id: 'refunds', label: 'Refunds Info', icon: ArrowPathRoundedSquareIcon },
            { id: 'agreements', label: 'Legal Agreements', icon: DocumentTextIcon },
            { id: 'status_logs', label: 'Status Logs', icon: ClockIcon },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 py-3 border-b-2 font-semibold text-sm transition-all
                ${activeTab === tab.id
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Contents */}
      <div className="mt-4">
        {activeTab === 'general' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Identity & Passport */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b pb-2">Identity & Passport</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-sm">
                <span className="text-slate-400">Full Name</span>
                <span className="text-slate-700 font-semibold">{applicant.full_name || '—'}</span>
                <span className="text-slate-400">Passport Number</span>
                <span className="text-slate-700 font-semibold font-mono">{applicant.passport_number || '—'}</span>
                <span className="text-slate-400">Passport Issue</span>
                <span className="text-slate-700 font-semibold">{applicant.passport_issue_date || '—'}</span>
                <span className="text-slate-400">Passport Expiry</span>
                <span className="text-slate-700 font-semibold">{applicant.passport_expiry_date || '—'}</span>
                <span className="text-slate-400">NID Number</span>
                <span className="text-slate-700 font-semibold font-mono">{applicant.nid_number || '—'}</span>
                <span className="text-slate-400">Date of Birth</span>
                <span className="text-slate-700 font-semibold">{applicant.date_of_birth || '—'}</span>
                <span className="text-slate-400">Place of Birth</span>
                <span className="text-slate-700 font-semibold">{applicant.place_of_birth || '—'}</span>
                <span className="text-slate-400">Current Country</span>
                <span className="text-slate-700 font-semibold">{applicant.current_country || '—'}</span>
              </div>
            </div>

            {/* Profile Details */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b pb-2">Profile & Contact</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-sm">
                <span className="text-slate-400">Gender</span>
                <span className="text-slate-700 font-semibold capitalize">{applicant.profile?.gender?.toLowerCase() || '—'}</span>
                <span className="text-slate-400">Phone</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.phone || '—'}</span>
                <span className="text-slate-400">Email</span>
                <span className="text-slate-700 font-semibold break-all">{applicant.profile?.email || '—'}</span>
                <span className="text-slate-400">Father's Name</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.father_name || '—'}</span>
                <span className="text-slate-400">Mother's Name</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.mother_name || '—'}</span>
                <span className="text-slate-400">Nationality</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.nationality || '—'}</span>
                <span className="text-slate-400">Marital Status</span>
                <span className="text-slate-700 font-semibold capitalize">{applicant.profile?.marital_status?.toLowerCase() || '—'}</span>
                <span className="text-slate-400">Occupation</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.occupation || '—'}</span>
              </div>
            </div>

            {/* Process Assignment */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b pb-2">Visa & Assignment</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-sm">
                <span className="text-slate-400">Visa</span>
                <span className="text-slate-700 font-semibold">{applicant.visa_name || '—'}</span>
                <span className="text-slate-400">Target Job (Primary)</span>
                <span className="text-slate-700 font-semibold">{applicant.job?.title || applicant.job_name || (typeof applicant.job === 'string' && !applicant.job.includes('-') ? applicant.job : '—')}</span>
                <span className="text-slate-400">Target Job (Secondary)</span>
                <span className="text-slate-700 font-semibold">{applicant.secondary_job_name || '—'}</span>
                <span className="text-slate-400">Status</span>
                <span className="text-slate-700 font-semibold">{applicant.status?.name || '—'}</span>
                <span className="text-slate-400">Assigned Staff</span>
                <span className="text-slate-700 font-semibold">{applicant.assigned_staff_name || '—'}</span>
                <span className="text-slate-400">Assigned Lawyer</span>
                <span className="text-slate-700 font-semibold">{applicant.lawyer?.name || applicant.lawyer_name || applicant.lawyer || '—'}</span>
                <span className="text-slate-400">Allocated Slot</span>
                <span className="text-slate-700 font-semibold">{applicant.slot_month ? new Date(applicant.slot_month).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—'}</span>
                <span className="text-slate-400">Payment Plan</span>
                <span className="text-slate-700 font-semibold">{applicant.payment_plan_installments} Installments</span>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b pb-2">Emergency Contact</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-sm">
                <span className="text-slate-400">Contact Name</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.emergency_contact_name || '—'}</span>
                <span className="text-slate-400">Contact Phone</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.emergency_contact_phone || '—'}</span>
                <span className="text-slate-400">Relation</span>
                <span className="text-slate-700 font-semibold">{applicant.profile?.emergency_contact_relation || '—'}</span>
              </div>
            </div>

            {/* Tags */}
            {applicant.tags?.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4 col-span-full">
                <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b pb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {applicant.tags.map(tag => (
                    <span key={tag.id} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold">{tag.name}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'addresses' && (
          <div className="space-y-6">
            <CrudTable
              isNested={true}
              title="Addresses"
              subtitle="Manage applicant's addresses."
              endpoint={`/applicants/${id}/addresses/`}
              queryKey={`applicant-addresses-${id}`}
              columns={[
                { header: 'Type', accessor: 'address_type' },
                { header: 'Village', accessor: 'village' },
                { header: 'Post Office', accessor: 'post_office' },
                { header: 'District', accessor: 'district' },
                { header: 'Country', accessor: 'country_name' },
              ]}
              formFields={[
                { name: 'address_type', label: 'Address Type (e.g. Present, Permanent)', type: 'text', required: true },
                { name: 'village', label: 'Village', type: 'text' },
                { name: 'post_office', label: 'Post Office', type: 'text' },
                { name: 'police_station', label: 'Police Station', type: 'text' },
                { name: 'district', label: 'District', type: 'text' },
                { name: 'country', label: 'Country', type: 'select', options: countryOptions, required: true },
              ]}
            />
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-6">
            <CrudTable
              isNested={true}
              title="Documents"
              subtitle="Manage applicant's documents."
              endpoint={`/applicants/${id}/documents/`}
              queryKey={`applicant-documents-${id}`}
              columns={[
                { header: 'Type', accessor: 'document_type' },
                { header: 'File', render: (item) => item.file ? <a href={item.file} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">View File</a> : 'N/A' },
                { header: 'Verified', render: (item) => item.verified ? 'Yes' : 'No' },
              ]}
              formFields={[
                {
                  name: 'document_type',
                  label: 'Document Type',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'PASSPORT', label: 'Passport' },
                    { value: 'BIRTH_CERTIFICATE', label: 'Birth Certificate' },
                    { value: 'NID', label: 'National ID' },
                    { value: 'PHOTO', label: 'Photograph' },
                    { value: 'IELTS', label: 'IELTS Certificate' },
                    { value: 'BANK_STATEMENT', label: 'Bank Statement' },
                    { value: 'MEDICAL', label: 'Medical Report' },
                    { value: 'POLICE_CLEARANCE', label: 'Police Clearance' },
                    { value: 'EDUCATIONAL', label: 'Educational Certificate' },
                    { value: 'OTHER', label: 'Other' },
                  ]
                },
                { name: 'title', label: 'Title (if Other)', type: 'text', required: false },
                { name: 'file', label: 'File', type: 'file', required: true },
              ]}
            />
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="space-y-6">
            {/* Header / Add Payment Button */}
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-800 text-base">Payment Logs</h3>
              {!isPaymentComplete && (
                <button
                  type="button"
                  onClick={(e) => {
                    console.log('[ApplicantDetailPage] Add Payment Record button CLICKED');
                    e.preventDefault();
                    e.stopPropagation();
                    handleOpenAddPayment();
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-xl text-sm font-semibold shadow hover:bg-blue-800 transition-colors cursor-pointer relative z-10"
                >
                  <PlusIcon className="w-4 h-4" />
                  Add Payment Record
                </button>
              )}
            </div>

            {/* Payments Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto w-full">
              <table className="w-full text-sm whitespace-nowrap min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Receipt No.', 'Installment', 'Received Amount', 'Euro Equivalent (€)', 'Date', 'Method', 'Remarks', 'Action'].map((h) => (
                      <th key={h} className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {applicant.payments?.map((payment) => (
                    <tr key={payment.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-4 font-mono text-xs font-bold text-slate-500">{payment.receipt_number || `REC-${payment.id}`}</td>
                      <td className="px-5 py-4">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 capitalize">
                          {payment.installment_type ? payment.installment_type.toLowerCase() : 'installment'}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {getCurrencySymbol(payment.currency)}{Number(payment.amount).toLocaleString()} <span className="text-xs text-slate-400 font-mono font-normal">({payment.currency || 'EUR'})</span>
                      </td>
                      <td className="px-5 py-4 font-mono font-bold text-emerald-700">
                        €{Number(payment.euro_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-4 text-slate-500">{payment.payment_date || '—'}</td>
                      <td className="px-5 py-4 capitalize text-slate-600">{payment.payment_method || '—'}</td>
                      <td className="px-5 py-4 text-slate-500">{payment.note || payment.remarks || '—'}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePrintReceipt(payment)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            title="Open Full Receipt Viewer / Download PDF"
                          >
                            <PrinterIcon className="w-4 h-4" /> Receipt
                          </button>
                          <ActionMenu
                            label="Payment actions"
                            items={[
                              {
                                key: 'inspect',
                                label: embeddedPreviewPayment?.id === payment.id ? 'Viewing in Canvas' : 'Inspect in Canvas',
                                icon: EyeIcon,
                                onClick: () => setActivePreviewPaymentId(payment.id),
                              },
                              {
                                key: 'edit',
                                label: 'Edit Payment',
                                icon: PencilSquareIcon,
                                onClick: () => handleEditPayment(payment),
                              },
                              {
                                key: 'delete',
                                label: 'Delete Payment',
                                icon: TrashIcon,
                                tone: 'danger',
                                onClick: () => {
                                  if (window.confirm('Are you sure you want to delete this payment?')) {
                                    deletePaymentMutation.mutate(payment.id);
                                  }
                                },
                              },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!applicant.payments || applicant.payments.length === 0) && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">No payment logs found</td>
                    </tr>
                  )}
                </tbody>
                {applicant.payments && applicant.payments.length > 0 && (
                  <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                    <tr>
                      <td colSpan={3} className="px-5 py-3.5 text-right font-bold text-slate-600 uppercase text-xs">Total Euro Amount Received:</td>
                      <td className="px-5 py-3.5 font-mono font-extrabold text-emerald-800 text-sm">
                        €{applicant.payments.reduce((acc, p) => acc + (Number(p.euro_amount) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td colSpan={4}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Embedded Live Payment Receipt Viewer (matching Agreement PDF Viewer) */}
            {embeddedPreviewPayment && (
              <PaymentReceiptViewer
                applicant={applicant}
                payment={embeddedPreviewPayment}
                payments={existingPayments}
                onSelectPayment={(p) => setActivePreviewPaymentId(p.id)}
                companyInfo={companyInfo}
                currenciesList={currenciesList}
                onPrint={() => window.print()}
                onOpenFullscreen={() => handlePrintReceipt(embeddedPreviewPayment)}
                isFullscreen={false}
              />
            )}

            {/* Modal for Payment Record Creation */}
            {showPaymentModal && createPortal(
              <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl flex flex-col max-h-[90vh]">
                  {/* Header */}
                  <div className="flex items-center justify-between border-b pb-3 shrink-0">
                    <h3 className="font-bold text-slate-800 text-lg">{editPaymentId ? 'Edit Payment' : 'Record Payment'}</h3>
                    <button
                      onClick={() => { setShowPaymentModal(false); setPaymentError(null); setEditPaymentId(null); }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors text-lg font-bold leading-none"
                      title="Close"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Body (scrollable) */}
                  <div className="flex-1 overflow-y-auto py-4 pr-1 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Amount <span className="text-red-500">*</span></label>
                        <input
                          type="number"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          placeholder="e.g. 50000"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Currency</label>
                        <select
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                          {currenciesList.map(c => (
                            <option key={c.id} value={c.code}>{c.code} - {c.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Payment Method</label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                          <option value="CASH">Hand Cash</option>
                          <option value="BANK">Bank Transfer</option>
                          <option value="MOBILE_BANKING">Mobile Banking</option>
                          <option value="CHEQUE">Cheque</option>
                          <option value="ONLINE">Online Payment</option>
                        </select>
                      </div>
                      
                      {currency !== 'EUR' && (
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                            Euro Amount (€) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={euroAmount}
                            onChange={(e) => setEuroAmount(e.target.value)}
                            placeholder="e.g. 1000"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">
                            * Input Euro amount (€). System will calculate exchange rate.
                          </p>
                        </div>
                      )}
                      
                      {paymentAmount && Number(paymentAmount) > 0 && (
                        <div className="col-span-1 sm:col-span-2 bg-blue-50/80 border border-blue-100 rounded-xl p-3 flex justify-between items-center text-xs">
                          <span className="font-semibold text-blue-900">
                            Calculated Exchange Rate:
                          </span>
                          <span className="font-extrabold text-blue-700 text-sm">
                            {(() => {
                              const amt = Number(paymentAmount) || 0;
                              if (currency === 'EUR') return '1 EUR = 1 EUR';
                              const eur = Number(euroAmount) || 0;
                              if (eur > 0 && amt > 0) {
                                const rate = (amt / eur).toFixed(4);
                                return `1 EUR = ${rate} ${currency}`;
                              }
                              return '(Enter Euro Amount)';
                            })()}
                          </span>
                        </div>
                      )}
                      
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Installment Type</label>
                        {isPaymentComplete ? (
                          <div className="w-full px-3 py-2 border border-green-200 bg-green-50 rounded-xl text-sm text-green-700 font-semibold">
                            ✓ All installments recorded
                          </div>
                        ) : (
                          <input
                            type="text"
                            readOnly
                            value={nextInstallmentLabel}
                            className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-600 font-medium"
                          />
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Payment Date</label>
                        <input
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Receipt No (Optional)</label>
                        <input
                          type="text"
                          value={receiptNumber}
                          onChange={(e) => setReceiptNumber(e.target.value)}
                          placeholder="Auto-generated if empty"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                      {/* Countdown Days - Only available and shown for 2nd payment (Optional) */}
                      {(editPaymentId ? (existingPayments.find(p => p.id === editPaymentId)?.installment_type === 'SECOND') : (nextInstallmentType === 'SECOND')) && (
                        <div className="col-span-1 sm:col-span-2">
                          <label className="block text-xs font-bold text-blue-700 uppercase mb-1">
                            Countdown Days (Optional - Target Days for Track Status Page)
                          </label>
                          <input
                            type="number"
                            value={countdownDays}
                            onChange={(e) => setCountdownDays(e.target.value)}
                            placeholder="e.g. 190 (Optional - Type days count for public status countdown)"
                            className="w-full px-3 py-2 border border-blue-200 bg-blue-50/20 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-bold text-slate-800"
                          />
                        </div>
                      )}
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Reference (Bank/Bkash TxID)</label>
                        <input
                          type="text"
                          value={reference}
                          onChange={(e) => setReference(e.target.value)}
                          placeholder="TxID or Check Number"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Remarks</label>
                        <textarea
                          value={paymentRemarks}
                          onChange={(e) => setPaymentRemarks(e.target.value)}
                          placeholder="Any additional notes..."
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 h-16"
                        />
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <div className="flex items-center justify-between mb-1.5 gap-2">
                          <label className="block text-xs font-bold text-orange-800 uppercase">
                            Important Note (Printed on Receipt)
                          </label>
                          {importantNotePresets && importantNotePresets.length > 0 && (
                            <select
                              onChange={(e) => {
                                const selected = importantNotePresets.find(n => n.id === e.target.value);
                                if (selected) setImportantNote(selected.content);
                              }}
                              defaultValue=""
                              className="text-[11px] bg-orange-100/70 hover:bg-orange-100 border border-orange-200 rounded-lg px-2 py-1 text-orange-900 font-bold focus:outline-none cursor-pointer"
                            >
                              <option value="" disabled>Select Preset Note Template...</option>
                              {importantNotePresets.map((preset) => (
                                <option key={preset.id} value={preset.id}>
                                  {preset.title} {preset.is_default ? '(Default)' : ''}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        <textarea
                          value={importantNote}
                          onChange={(e) => setImportantNote(e.target.value)}
                          placeholder="Select a preset note template above or type custom note..."
                          className="w-full px-3 py-2 border border-orange-200 bg-orange-50/30 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 h-20 leading-relaxed font-medium"
                        />
                      </div>

                      {/* Authorized Signature & Seal Image Selection (from System Settings -> Company Logo & Brand Variations) */}
                      <div className="col-span-1 sm:col-span-2">
                        <div className="flex items-center justify-between mb-1.5 gap-2">
                          <label className="block text-xs font-bold text-slate-600 uppercase">
                            Authorized Signature &amp; Seal Image
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowSignatureImagePicker(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                          >
                            <PhotoIcon className="w-4 h-4" />
                            {authorizedSignatureImage ? 'Change Image' : 'Image Selection'}
                          </button>
                        </div>

                        {authorizedSignatureImage ? (
                          <div className="flex items-center justify-between gap-3 p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-24 h-12 bg-white border border-slate-200 rounded-lg p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                <img
                                  src={authorizedSignatureImage}
                                  alt="Selected Authorized Signature & Seal"
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-700">Selected Signature / Seal</p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  Displayed above Authorized Signature &amp; Seal on receipt
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAuthorizedSignatureImage('')}
                              className="px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <div className="px-3 py-2.5 bg-slate-50/70 border border-dashed border-slate-300 rounded-xl text-[11px] text-slate-500 flex items-center justify-between gap-2">
                            <span>No image selected. Pick from System Settings → Company Logo &amp; Brand Variations.</span>
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Separate section for Applicant Profile update (only on 2nd payment) */}
                    {nextInstallmentType === 'SECOND' && !isPaymentComplete && (
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mt-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Preferred Refund Method</label>
                        <select
                          value={preferredRefundMethod}
                          onChange={(e) => setPreferredRefundMethod(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                          <option value="BANK">Bank Transfer</option>
                          <option value="CHEQUE">Cheque</option>
                          <option value="CASH">Cash</option>
                        </select>
                        <p className="text-[10px] text-slate-400 mt-1">* This updates the applicant's profile for future refund processing.</p>
                      </div>
                    )}
                    {/* Error display */}
                    {paymentError && (
                      <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        ⚠ {paymentError}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="flex gap-2 justify-end text-sm font-semibold pt-3 border-t shrink-0">
                    <button
                      onClick={() => { setShowPaymentModal(false); setPaymentError(null); setEditPaymentId(null); }}
                      className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={addPaymentMutation.isPending || editPaymentMutation.isPending}
                      onClick={() => {
                        if (!paymentAmount) return setPaymentError('Amount is required.');
                        if (currency !== 'EUR' && (!euroAmount || Number(euroAmount) <= 0)) {
                          return setPaymentError('Euro Amount is required and must be greater than 0.');
                        }
                        setPaymentError(null);
                        if (nextInstallmentType === 'SECOND') {
                          updateProfileMutation.mutate({ preferred_refund_method: preferredRefundMethod });
                        }

                        const isSecondModal = editPaymentId ? (existingPayments.find(p => p.id === editPaymentId)?.installment_type === 'SECOND') : (nextInstallmentType === 'SECOND');

                        const amtNum = Number(paymentAmount) || 0;
                        const eurNum = currency === 'EUR' ? amtNum : (Number(euroAmount) || 0);
                        const calcRate = (amtNum > 0 && eurNum > 0) ? Number((amtNum / eurNum).toFixed(4)) : null;

                        const payload = {
                          amount: amtNum,
                          payment_method: paymentMethod,
                          currency: currency,
                          payment_date: paymentDate,
                          reference: reference,
                          receipt_number: receiptNumber,
                          note: paymentRemarks,
                          important_note: importantNote,
                          authorized_signature_image: authorizedSignatureImage || '',
                          manual_exchange_rate: calcRate ? String(calcRate) : null,
                          euro_amount: eurNum ? Number(eurNum.toFixed(2)) : null,
                          countdown_days: (isSecondModal && countdownDays) ? Number(countdownDays) : null,
                        };

                        if (editPaymentId) {
                          editPaymentMutation.mutate(payload);
                        } else {
                          payload.installment_type = nextInstallmentType;
                          payload.applicant = id;
                          addPaymentMutation.mutate(payload);
                        }
                      }}
                      className="px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {addPaymentMutation.isPending || editPaymentMutation.isPending ? 'Saving…' : editPaymentId ? 'Update Payment' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )}

            {/* Brand Image Picker Modal (System Settings -> Company Logo & Brand Variations) */}
            <BrandImagePickerModal
              isOpen={showSignatureImagePicker}
              onClose={() => setShowSignatureImagePicker(false)}
              selectedUrl={authorizedSignatureImage}
              onSelect={setAuthorizedSignatureImage}
              companyInfo={companyInfo}
              companyLogos={companyLogosList}
            />
          </div>
        )}

        {activeTab === 'refunds' && (() => {
          const secondPaymentsList = existingPayments.filter((p) => p.installment_type === 'SECOND');
          const secondPayBaseEur = (secondPaymentsList.length > 0 ? secondPaymentsList : existingPayments).reduce(
            (acc, p) => acc + (Number(p.euro_amount) || 0),
            0
          );
          const methodLabels = {
            BANK: 'Bank Transfer',
            BANK_TRANSFER: 'Bank Transfer',
            CHEQUE: 'Cheque',
            CASH: 'Cash',
            WESTERN_UNION: 'Western Union',
            MOBILE_BANKING: 'Mobile Banking',
          };

          return (
            <div className="space-y-5 sm:space-y-6">
              {/* Notice Banner if applicant is not rejected yet */}
              {!isRejected && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-start gap-2.5">
                  <span className="shrink-0">⚠️</span>
                  <span>Notice: Refund records can only be generated once the applicant&apos;s status indicates a rejection.</span>
                </div>
              )}

              {/* Modern Responsive Refund Overview & Action Card */}
              <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base sm:text-lg flex items-center gap-2">
                      <ArrowPathRoundedSquareIcon className="w-5 h-5 text-[#1b3b6f] shrink-0" />
                      Refund Management &amp; Receipts
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Automated 2-step refund disbursement supporting Bank Transfer, Cheque, Cash, and Western Union.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRefundModal(true)}
                    disabled={activeRefund?.refund_status === 'paid'}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1b3b6f] text-white rounded-xl text-xs sm:text-sm font-bold shadow hover:bg-[#0f2547] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
                    title={
                      activeRefund?.refund_status === 'paid'
                        ? 'An active paid refund already exists. Cancel/Void it first to issue a new refund.'
                        : 'Open Automated Refund Receipt Wizard'
                    }
                  >
                    <PlusIcon className="w-4 h-4 shrink-0" />
                    {activeRefund && activeRefund.refund_status !== 'paid'
                      ? 'Configure / Update Refund'
                      : 'Approve & Disburse Refund'}
                  </button>
                </div>

                {/* Responsive KPI Tiles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      2nd Payment Base (EUR)
                    </p>
                    <p className="text-lg font-black text-slate-900 font-mono mt-1 tabular-nums">
                      €{secondPayBaseEur.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/80">
                      Standard 80% Refundable
                    </p>
                    <p className="text-lg font-black text-emerald-700 font-mono mt-1 tabular-nums">
                      €{(secondPayBaseEur * 0.8).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  <div className="bg-blue-50/50 border border-blue-200/70 rounded-xl p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700/80">
                      Active Refund Status
                    </p>
                    <div className="mt-1.5">
                      {activeRefund ? (
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                          activeRefund.refund_status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {activeRefund.refund_status} ({Number(activeRefund.refund_percentage || 80)}%)
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-500">No Active Refund</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Supported Methods
                    </p>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {['Bank', 'Cheque', 'Cash', 'Western Union'].map((lbl) => (
                        <span key={lbl} className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-600">
                          {lbl}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Stacked Cards (< md) */}
              <div className="md:hidden space-y-3">
                {existingRefunds.map((refund) => {
                  const mKey = (refund.refund_method || '').toUpperCase();
                  const mLabel = methodLabels[mKey] || refund.refund_method || '—';
                  const isCancelled = refund.refund_status === 'cancelled';
                  const isPaid = refund.refund_status === 'paid';
                  return (
                    <div
                      key={refund.id}
                      className={`bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 space-y-3 ${isCancelled ? 'opacity-65 bg-slate-50/60' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className={`font-mono text-xs font-black ${isCancelled ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {refund.receipt_number || `REF-${refund.id}`}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {refund.refund_date ? new Date(refund.refund_date).toLocaleDateString('en-GB') : '—'}
                          </p>
                        </div>
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : isCancelled
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {isCancelled ? 'Cancelled / Void' : refund.refund_status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Method</span>
                          <span className="font-bold text-blue-800">{mLabel}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Percentage</span>
                          <span className="font-mono font-bold text-slate-800">{Number(refund.refund_percentage || 80)}%</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Refund Amount</span>
                          <span className="font-mono font-bold text-slate-900">
                            {getCurrencySymbol(refund.currency || 'EUR')}{Number(refund.refund_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })} ({refund.currency || 'EUR'})
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Euro Equivalent</span>
                          <span className="font-mono font-bold text-emerald-700">
                            €{Number(refund.euro_amount || refund.refund_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRefundForPrint(refund);
                            setActivePreviewRefundId(refund.id);
                            setShowRefundPrintView(true);
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        >
                          <PrinterIcon className="w-4 h-4" /> View / Print Receipt
                        </button>
                        <ActionMenu
                          label="Refund actions"
                          items={[
                            {
                              key: 'inspect',
                              label: embeddedPreviewRefund?.id === refund.id ? 'Viewing in Canvas' : 'Inspect in Canvas',
                              icon: EyeIcon,
                              onClick: () => setActivePreviewRefundId(refund.id),
                            },
                            !isPaid && !isCancelled
                              ? {
                                  key: 'paid',
                                  label: 'Mark as Paid',
                                  icon: CheckCircleIcon,
                                  tone: 'success',
                                  disabled: markRefundPaidMutation.isPending,
                                  onClick: () => {
                                    if (window.confirm('Are you sure you want to mark this refund as Paid? This will send an email to the applicant.')) {
                                      markRefundPaidMutation.mutate(refund.id);
                                    }
                                  },
                                }
                              : null,
                            !isCancelled
                              ? {
                                  key: 'cancel',
                                  label: 'Cancel / Void',
                                  icon: ArrowPathRoundedSquareIcon,
                                  tone: 'warning',
                                  disabled: cancelRefundMutation.isPending,
                                  onClick: () => {
                                    const reason = window.prompt(
                                      isPaid
                                        ? 'Cancel / Void this PAID refund receipt to preserve audit history and allow issuing a replacement? Optional reason:'
                                        : 'Cancel / Void this refund record? Optional reason:',
                                      ''
                                    );
                                    if (reason !== null) {
                                      cancelRefundMutation.mutate({ refundId: refund.id, reason });
                                    }
                                  },
                                }
                              : null,
                            !isPaid
                              ? {
                                  key: 'delete',
                                  label: 'Delete Refund',
                                  icon: TrashIcon,
                                  tone: 'danger',
                                  disabled: deleteRefundMutation.isPending,
                                  onClick: () => {
                                    if (window.confirm('Are you sure you want to delete this refund record? This action cannot be undone.')) {
                                      deleteRefundMutation.mutate(refund.id);
                                    }
                                  },
                                }
                              : null,
                          ]}
                        />
                      </div>
                    </div>
                  );
                })}
                {existingRefunds.length === 0 && (
                  <div className="bg-white rounded-2xl p-8 text-center text-slate-400 text-xs border border-slate-100">
                    No refund receipts generated yet. Tap &ldquo;Approve &amp; Disburse Refund&rdquo; to launch the 2-step refund wizard.
                  </div>
                )}
              </div>

              {/* Desktop Refunds Table (md+) */}
              <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto w-full">
                <table className="w-full text-sm whitespace-nowrap">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      {['Receipt No.', 'Refund Date', 'Method', 'Percentage', 'Refund Amount', 'Euro Equivalent (€)', 'Status', 'Actions'].map((h) => (
                        <th key={h} className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {existingRefunds.map((refund) => {
                      const mKey = (refund.refund_method || '').toUpperCase();
                      const mLabel = methodLabels[mKey] || refund.refund_method || '—';
                      const isCancelled = refund.refund_status === 'cancelled';
                      const isPaid = refund.refund_status === 'paid';
                      return (
                        <tr key={refund.id} className={`hover:bg-slate-50/50 ${isCancelled ? 'opacity-60 bg-slate-50/40' : ''}`}>
                          <td className={`px-5 py-4 font-mono text-xs font-bold ${isCancelled ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                            {refund.receipt_number || `REF-${refund.id}`}
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-slate-600">
                            {refund.refund_date ? new Date(refund.refund_date).toLocaleDateString('en-GB') : '—'}
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
                              {mLabel}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs font-bold text-slate-700">
                            {Number(refund.refund_percentage || 80)}%
                          </td>
                          <td className="px-5 py-4 font-semibold text-slate-900">
                            {getCurrencySymbol(refund.currency || 'EUR')}{Number(refund.refund_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                            <span className="text-xs text-slate-400 font-mono font-normal">({refund.currency || 'EUR'})</span>
                          </td>
                          <td className="px-5 py-4 font-mono font-bold text-emerald-700">
                            €{Number(refund.euro_amount || refund.refund_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-800'
                                : isCancelled
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {isCancelled ? 'Cancelled / Void' : refund.refund_status}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRefundForPrint(refund);
                                  setActivePreviewRefundId(refund.id);
                                  setShowRefundPrintView(true);
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                                title="Open Full Refund Receipt Viewer / Print PDF"
                              >
                                <PrinterIcon className="w-4 h-4" /> Receipt
                              </button>
                              <ActionMenu
                                label="Refund actions"
                                items={[
                                  {
                                    key: 'inspect',
                                    label: embeddedPreviewRefund?.id === refund.id ? 'Viewing in Canvas' : 'Inspect in Canvas',
                                    icon: EyeIcon,
                                    onClick: () => setActivePreviewRefundId(refund.id),
                                  },
                                  !isPaid && !isCancelled
                                    ? {
                                        key: 'paid',
                                        label: 'Mark as Paid',
                                        icon: CheckCircleIcon,
                                        tone: 'success',
                                        disabled: markRefundPaidMutation.isPending,
                                        onClick: () => {
                                          if (window.confirm('Are you sure you want to mark this refund as Paid? This will send an email to the applicant.')) {
                                            markRefundPaidMutation.mutate(refund.id);
                                          }
                                        },
                                      }
                                    : null,
                                  !isCancelled
                                    ? {
                                        key: 'cancel',
                                        label: 'Cancel / Void',
                                        icon: ArrowPathRoundedSquareIcon,
                                        tone: 'warning',
                                        disabled: cancelRefundMutation.isPending,
                                        onClick: () => {
                                          const reason = window.prompt(
                                            isPaid
                                              ? 'Cancel / Void this PAID refund receipt to preserve audit history and allow issuing a replacement? Optional reason:'
                                              : 'Cancel / Void this refund record? Optional reason:',
                                            ''
                                          );
                                          if (reason !== null) {
                                            cancelRefundMutation.mutate({ refundId: refund.id, reason });
                                          }
                                        },
                                      }
                                    : null,
                                  !isPaid
                                    ? {
                                        key: 'delete',
                                        label: 'Delete Refund',
                                        icon: TrashIcon,
                                        tone: 'danger',
                                        disabled: deleteRefundMutation.isPending,
                                        onClick: () => {
                                          if (window.confirm('Are you sure you want to delete this refund record? This action cannot be undone.')) {
                                            deleteRefundMutation.mutate(refund.id);
                                          }
                                        },
                                      }
                                    : null,
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {existingRefunds.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          No refund receipts generated yet. Click &ldquo;Approve &amp; Disburse Refund&rdquo; to launch the 2-step refund wizard.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Embedded Live Refund Receipt Preview Canvas (matching Payment & Agreement PDF Viewer) */}
              {embeddedPreviewRefund && (
                <RefundReceiptViewer
                  applicant={applicant}
                  refund={embeddedPreviewRefund}
                  refunds={existingRefunds}
                  onSelectRefund={(r) => setActivePreviewRefundId(r.id)}
                  companyInfo={companyInfo}
                  currenciesList={currenciesList}
                  onPrint={() => window.print()}
                  onOpenFullscreen={() => {
                    setSelectedRefundForPrint(embeddedPreviewRefund);
                    setShowRefundPrintView(true);
                  }}
                  isFullscreen={false}
                />
              )}

              {/* 2-Step Automated Refund Receipt Wizard Modal */}
              <RefundWizardModal
                isOpen={showRefundModal}
                onClose={() => setShowRefundModal(false)}
                applicant={applicant}
                currenciesList={currenciesList}
                companyInfo={companyInfo}
                companyLogosList={companyLogosList}
                onSubmit={(payload) => generateRefundMutation.mutate(payload)}
                isSubmitting={generateRefundMutation.isPending}
              />
            </div>
          );
        })()}

        {activeTab === 'agreements' && (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-100 shadow-sm space-y-5 sm:space-y-6">
            {!((hasInitial && hasSecond) || isPaymentComplete) ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <DocumentTextIcon className="w-14 h-14 text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-700 text-base sm:text-lg">Agreement Locked</h3>
                <p className="text-slate-500 text-xs sm:text-sm mt-2 max-w-md">
                  Agreement generation is locked until the 2nd payment is completed.
                  Please collect the 2nd payment installment to unlock all agreement documents.
                </p>
              </div>
            ) : (
              <>
                {/* Header & Main Print Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 text-base sm:text-lg flex items-center gap-2">
                      <DocumentCheckIcon className="w-6 h-6 text-blue-600 shrink-0" />
                      Applicant Agreements Dossier
                    </h3>
                    <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                      Review and print complete legal agreements for <span className="font-semibold text-slate-700">{applicant?.full_name}</span> across standard A4 paper.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePrint('all')}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow hover:bg-blue-800 transition-colors shrink-0 cursor-pointer"
                  >
                    <PrinterIcon className="w-4 h-4 shrink-0" />
                    Print All Agreements (Dossier)
                  </button>
                </div>

                {/* Responsive Settings Row: Language Toggle + Custom Print Settings */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                  {/* Bengali Language Toggle */}
                  <div className="xl:col-span-6 p-4 bg-gradient-to-r from-amber-50/90 via-orange-50/50 to-amber-50/80 border border-amber-200/80 rounded-xl flex flex-col justify-between gap-3">
                    <label className="flex items-start sm:items-center gap-3 cursor-pointer select-none">
                      <div className="relative shrink-0 mt-0.5 sm:mt-0">
                        <input
                          type="checkbox"
                          checked={showBengali}
                          onChange={(e) => setShowBengali(e.target.checked)}
                          className="sr-only"
                        />
                        <div className={`w-11 h-6 rounded-full transition-colors ${showBengali ? 'bg-amber-500' : 'bg-slate-300'}`}>
                          <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${showBengali ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 text-xs sm:text-sm flex flex-wrap items-center gap-2">
                          Include Bengali (বাংলা)
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${showBengali ? 'bg-amber-200 text-amber-800' : 'bg-slate-200 text-slate-600'}`}>
                            {showBengali ? 'Trilingual (EN + AR + BN)' : 'Bilingual (EN + AR)'}
                          </span>
                        </p>
                        <p className="text-slate-600 text-[11px] sm:text-xs mt-0.5 leading-relaxed">
                          {showBengali
                            ? 'ON — Side-by-side Arabic & Bengali columns with balanced A4 pagination.'
                            : 'OFF — English top, full-width Arabic bottom with clean RTL justification.'}
                        </p>
                      </div>
                    </label>
                    <div className="text-[11px] text-amber-900/80 bg-white/75 px-3 py-1.5 rounded-lg border border-amber-200/60 flex items-center gap-2">
                      <span>📄</span>
                      <span>Multi-page contracts auto-paginate across A4 sheets with sentence-justified splits.</span>
                    </div>
                  </div>

                  {/* Agreement Print Customization: Reference No & Date */}
                  <div className="xl:col-span-6 p-4 bg-slate-50/70 border border-slate-200 rounded-xl flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0 border border-blue-100">
                        <PencilSquareIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex flex-wrap items-center gap-2">
                          Generous Agreement Print Settings
                          <span className="text-[10px] font-normal lowercase text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded">customizable</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Reference No displays on generous templates only. Date defaults to today.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                        <label className="text-[11px] font-bold text-slate-600 shrink-0">
                          Ref No:
                        </label>
                        <input
                          type="text"
                          value={agreementRefNo}
                          onChange={(e) => setAgreementRefNo(e.target.value)}
                          placeholder="Optional..."
                          className="w-full min-w-0 px-2 py-1 text-xs font-mono font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                        <label className="text-[11px] font-bold text-slate-600 shrink-0">
                          Date:
                        </label>
                        <input
                          type="text"
                          value={agreementDate}
                          onChange={(e) => setAgreementDate(e.target.value)}
                          placeholder={new Date().toLocaleDateString('en-GB')}
                          className="w-full min-w-0 px-2 py-1 text-xs font-mono font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setAgreementDate(new Date().toLocaleDateString('en-GB'))}
                          className="text-[10px] text-blue-600 hover:text-blue-800 font-bold underline cursor-pointer shrink-0"
                          title="Set to today's date"
                        >
                          Today
                        </button>
                        {agreementDate && (
                          <button
                            type="button"
                            onClick={() => setAgreementDate('')}
                            className="text-[10px] text-slate-400 hover:text-slate-600 font-bold cursor-pointer shrink-0"
                            title="Clear custom date"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Agreement Cards: Grouped by Agreement, NOT by Page */}
                {(() => {
                  const isExtra = (t) => {
                    if (!t) return false;
                    if (t.sequence && t.sequence >= 3) return true;
                    if (t.body && typeof t.body === 'string' && t.body.startsWith('{')) {
                      try {
                        const parsed = JSON.parse(t.body);
                        if (parsed.is_extra || parsed.__is_extra) return true;
                      } catch {}
                    }
                    return false;
                  };
                  const allTmpls = [...(templates || [])].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
                  const baseTmpls = allTmpls.filter(t => !isExtra(t));
                  const tmpl1 = baseTmpls.length > 0 ? baseTmpls[0] : (allTmpls.find(t => t.sequence === 1) || null);
                  const tmpl2 = baseTmpls.length > 1 ? baseTmpls[1] : (allTmpls.find(t => t.sequence === 2) || null);
                  const extraTemplates = allTmpls.filter(t => isExtra(t) || (t.sequence && t.sequence >= 3) || !baseTmpls.slice(0, 2).includes(t));

                  const agreementDocs = [
                    {
                      id: 'all',
                      title: 'All Agreements (Full Dossier Package)',
                      shortTitle: 'All Agreements',
                      desc: 'Complete compiled packet including Main Service Agreement, General Terms, and all custom agreements.',
                      type: 'all',
                      badge: 'Complete Dossier',
                      badgeColor: 'bg-indigo-100 text-indigo-700 border-indigo-200',
                      clausesCount: (tmpl1?.clauses?.length || 15) + (tmpl2?.clauses?.length || 6) + extraTemplates.reduce((sum, t) => sum + (t.clauses?.length || 0), 0),
                      pagesEstimate: `${(showBengali ? 5 : 4) + extraTemplates.length} Pages`,
                      isAll: true,
                    },
                    {
                      id: 'main',
                      title: '1. Employment & Visa Service Agreement',
                      shortTitle: '1. Main Agreement',
                      desc: 'Primary contract comprising Applicant Info, Payment Details & Receipt, and Clauses 1–15.',
                      type: 'main',
                      badge: 'Multi-Page Agreement',
                      badgeColor: 'bg-blue-100 text-blue-700 border-blue-200',
                      clausesCount: (tmpl1?.clauses || []).length || 15,
                      pagesEstimate: showBengali ? '3 to 4 Pages' : '2 to 3 Pages',
                    },
                    {
                      id: 'general',
                      title: '2. General Terms & Conditions',
                      shortTitle: '2. General T&C',
                      desc: 'Standard agency operational policies, candidate obligations, and service terms.',
                      type: 'general',
                      badge: 'Multi-Page Agreement',
                      badgeColor: 'bg-emerald-100 text-emerald-700 border-emerald-200',
                      clausesCount: (tmpl2?.clauses || []).length || 6,
                      pagesEstimate: showBengali ? '1 to 2 Pages' : '1 Page',
                    },
                    ...extraTemplates.map((t, idx) => ({
                      id: String(t.id),
                      title: `${idx + 3}. ${t.title || t.name || `Agreement ${t.sequence || idx + 3}`}`,
                      shortTitle: `${idx + 3}. ${t.title || t.name || `Agreement ${idx + 3}`}`,
                      desc: t.details || (!t.body?.startsWith('{') ? t.body : '') || `${(t.clauses || []).length} custom clauses defined in this agreement template.`,
                      type: t.id,
                      badge: 'Custom Agreement',
                      badgeColor: 'bg-purple-100 text-purple-700 border-purple-200',
                      clausesCount: (t.clauses || []).length,
                      pagesEstimate: `${Math.max(1, Math.ceil((t.clauses || []).length / (showBengali ? 3 : 5)))} Page(s)`,
                    })),
                  ];

                  const currentActiveDoc = agreementDocs.find(d => d.type === selectedAgreementDoc) || agreementDocs[0];

                  return (
                    <div className="space-y-6">
                      {/* Agreements Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {agreementDocs.map((doc) => {
                          const isSelected = selectedAgreementDoc === doc.type;
                          return (
                            <div
                              key={doc.id}
                              onClick={() => setSelectedAgreementDoc(doc.type)}
                              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                                isSelected
                                  ? 'border-blue-600 bg-blue-50/70 shadow-md ring-2 ring-blue-500/30'
                                  : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${doc.badgeColor}`}>
                                    {doc.badge}
                                  </span>
                                  <span className="text-[11px] font-semibold text-slate-500 font-mono">
                                    {doc.pagesEstimate}
                                  </span>
                                </div>
                                <h4 className="font-bold text-slate-800 text-sm">{doc.title}</h4>
                                <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">{doc.desc}</p>
                              </div>

                              <div className="pt-3 mt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium text-slate-500">
                                  {doc.clausesCount} Clause{doc.clausesCount === 1 ? '' : 's'}
                                </span>
                                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    onClick={() => setSelectedAgreementDoc(doc.type)}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                                      isSelected
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                                    }`}
                                    title="View this agreement in the live preview canvas below"
                                  >
                                    <EyeIcon className="w-3.5 h-3.5" />
                                    {isSelected ? 'Viewing' : 'Inspect'}
                                  </button>
                                  <button
                                    onClick={() => handlePrint(doc.type)}
                                    className="p-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-600 hover:text-white transition-colors"
                                    title="Print / Save PDF for this agreement"
                                  >
                                    <PrinterIcon className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Embedded Live Multi-Page A4 Document Canvas */}
                      <div className="rounded-2xl border border-slate-300 bg-slate-900 shadow-xl overflow-hidden mt-6">
                        {/* Responsive Canvas Header & Toolbar */}
                        <div className="px-4 sm:px-5 py-3 bg-slate-800/95 border-b border-slate-700 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                                Live Agreement Preview Canvas (A4)
                              </div>
                              <h4 className="font-bold text-white text-sm truncate">
                                {currentActiveDoc?.title}
                              </h4>
                            </div>
                          </div>

                          {/* Quick Document Pills Selector (horizontally scrollable on small screens) */}
                          <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-700/80 overflow-x-auto max-w-full">
                            {agreementDocs.map((doc) => (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => setSelectedAgreementDoc(doc.type)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                                  selectedAgreementDoc === doc.type
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                                }`}
                              >
                                {doc.shortTitle}
                              </button>
                            ))}
                          </div>

                          {/* Smooth Zoom & Action Controls */}
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-0.5 text-xs text-slate-300 shadow-inner">
                              <button
                                type="button"
                                onClick={() => setAgreementPreviewScale((s) => Math.max(0.4, Math.round((s - 0.1) * 100) / 100))}
                                disabled={agreementPreviewScale <= 0.4}
                                className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white disabled:opacity-35 cursor-pointer"
                                title="Zoom Out (-10%)"
                              >
                                <MagnifyingGlassMinusIcon className="w-4 h-4" />
                              </button>

                              <div className="hidden md:flex items-center gap-0.5 px-1">
                                {[0.5, 0.75, 1, 1.25, 1.5].map((preset) => {
                                  const pct = Math.round(preset * 100);
                                  const isActive = Math.abs(agreementPreviewScale - preset) < 0.02;
                                  return (
                                    <button
                                      key={pct}
                                      type="button"
                                      onClick={() => setAgreementPreviewScale(preset)}
                                      className={`px-2 py-1 rounded-lg text-[11px] transition-all cursor-pointer ${
                                        isActive
                                          ? 'bg-blue-600 text-white font-bold'
                                          : 'text-slate-300 hover:text-white hover:bg-slate-800 font-medium'
                                      }`}
                                      title={`Set zoom to ${pct}%`}
                                    >
                                      {pct}%
                                    </button>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                onClick={() => setAgreementPreviewScale((s) => Math.min(2.0, Math.round((s + 0.1) * 100) / 100))}
                                disabled={agreementPreviewScale >= 2.0}
                                className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white disabled:opacity-35 cursor-pointer"
                                title="Zoom In (+10%)"
                              >
                                <MagnifyingGlassPlusIcon className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setAgreementPreviewScale(0.75)}
                                className="ml-0.5 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-mono text-[11px] font-bold border-l border-slate-700 cursor-pointer"
                                title="Reset zoom"
                              >
                                {Math.round(agreementPreviewScale * 100)}%
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handlePrint(selectedAgreementDoc)}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-500 shadow transition-colors cursor-pointer"
                            >
                              <PrinterIcon className="w-4 h-4" />
                              Print / PDF
                            </button>
                          </div>
                        </div>

                        {/* A4 Pages Viewport (safe horizontal scroll on small viewports) */}
                        <div className="p-3 sm:p-8 bg-slate-800 overflow-x-auto flex justify-start sm:justify-center min-h-[420px] sm:min-h-[600px]">
                          <div
                            style={{ zoom: agreementPreviewScale, transition: 'zoom 150ms ease-out' }}
                            className="inline-flex flex-col items-center"
                          >
                            <AgreementPrintView
                              applicant={applicant}
                              templates={templates}
                              type={selectedAgreementDoc}
                              companyInfo={companyInfo}
                              showBengali={showBengali}
                              currenciesList={currenciesList}
                              customRefNo={activeRefNo}
                              customDate={activeDate}
                              onRefNoChange={setAgreementRefNo}
                              onDateChange={setAgreementDate}
                              isEditable={true}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {activeTab === 'status_logs' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-bold text-slate-800 text-base">Applicant Status History Logs</h3>
                <p className="text-slate-400 text-xs mt-0.5">Chronological record of status changes for this applicant.</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto w-full">
              <table className="w-full text-sm whitespace-nowrap min-w-[650px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Date & Time', 'Previous Status', 'New Status', 'Changed By', 'Remarks', 'Action'].map((h) => (
                      <th key={h} className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {statusLogs?.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-4 text-xs font-semibold text-slate-600">
                        {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {log.old_status_name ? (
                          <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-medium">{log.old_status_name}</span>
                        ) : (
                          <span className="text-slate-400">Initial</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs font-bold">
                        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full font-bold">{log.new_status_name || log.status}</span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 font-medium">
                        {log.changed_by_name || log.changed_by || 'System'}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500 max-w-xs truncate">
                        {log.remarks || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditStatusLogId(log.id);
                              const d = log.created_at ? new Date(log.created_at) : new Date();
                              d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
                              setEditStatusLogDate(d.toISOString().slice(0, 16));
                              setEditStatusLogRemarks(log.remarks || '');
                              setEditStatusLogNewStatus(log.new_status || log.status_id || '');
                              setShowStatusLogEditModal(true);
                            }}
                            className="p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-500 rounded-lg transition-colors cursor-pointer"
                            title="Edit Date/Time"
                          >
                            <PencilSquareIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this status log entry?')) {
                                deleteStatusLogMutation.mutate(log.id);
                              }
                            }}
                            disabled={deleteStatusLogMutation.isPending}
                            className="p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                            title="Delete Status Log Entry"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!statusLogs || statusLogs.length === 0) && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">No status log entries recorded yet</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Modal for Editing Status Log Entry */}
            {showStatusLogEditModal && (
              <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl flex flex-col">
                  <div className="flex items-center justify-between border-b pb-3 shrink-0">
                    <h3 className="font-bold text-slate-800 text-lg">Edit Status Log Entry</h3>
                    <button
                      onClick={() => setShowStatusLogEditModal(false)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors text-lg font-bold leading-none"
                      title="Close"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="py-4 space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Date and Time</label>
                      <input
                        type="datetime-local"
                        value={editStatusLogDate}
                        onChange={(e) => setEditStatusLogDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">New Status</label>
                      <select
                        value={editStatusLogNewStatus}
                        onChange={(e) => setEditStatusLogNewStatus(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
                      >
                        <option value="">(Keep current log status)</option>
                        {statusesList?.map((st) => {
                          const name = (st.name || '').toLowerCase();
                          const slug = (st.slug || '').toLowerCase();
                          let isLocked = false;
                          let lockReason = '';

                          if ((name.includes('1st payment') || slug.includes('1st-payment')) && !hasInitial) {
                            isLocked = true;
                            lockReason = 'Requires 1st Payment';
                          } else if ((name.includes('2nd payment') || slug.includes('2nd-payment')) && !hasSecond) {
                            isLocked = true;
                            lockReason = 'Requires 2nd Payment';
                          } else if ((name.includes('payment confirmed') || slug.includes('payment-confirmed')) && !isPaymentComplete) {
                            isLocked = true;
                            lockReason = 'Requires All Payments';
                          }

                          return (
                            <option key={st.id} value={st.id} disabled={isLocked} className={isLocked ? 'text-slate-400 bg-slate-50' : ''}>
                              {st.name}{lockReason ? ` (${lockReason})` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Remarks</label>
                      <textarea
                        value={editStatusLogRemarks}
                        onChange={(e) => setEditStatusLogRemarks(e.target.value)}
                        rows={3}
                        placeholder="Add remarks or notes..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end text-sm font-semibold pt-3 border-t shrink-0">
                    <button
                      onClick={() => setShowStatusLogEditModal(false)}
                      className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        const payload = {};
                        if (editStatusLogDate) {
                          const d = new Date(editStatusLogDate);
                          payload.created_at = d.toISOString();
                        }
                        payload.remarks = editStatusLogRemarks;
                        if (editStatusLogNewStatus) {
                          payload.new_status = editStatusLogNewStatus;
                        }
                        updateStatusLogMutation.mutate({
                          logId: editStatusLogId,
                          data: payload,
                        });
                      }}
                      disabled={updateStatusLogMutation.isPending}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {updateStatusLogMutation.isPending ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
