import React, { useState, useEffect } from 'react';
import {
  PrinterIcon,
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
  ArrowsPointingOutIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import RefundPrintView from './RefundPrintView';

const ZOOM_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.1;

const METHOD_LABELS = {
  BANK: 'Bank Transfer',
  BANK_TRANSFER: 'Bank Transfer',
  CHEQUE: 'Cheque',
  CASH: 'Cash',
  WESTERN_UNION: 'Western Union',
};

const getResponsiveDefaultScale = (fullscreen) => {
  if (typeof window === 'undefined') return fullscreen ? 0.9 : 0.75;
  const w = window.innerWidth;
  if (w < 640) return fullscreen ? 0.45 : 0.4;
  if (w < 1024) return fullscreen ? 0.72 : 0.62;
  return fullscreen ? 0.9 : 0.75;
};

export default function RefundReceiptViewer({
  applicant,
  refund,
  refunds = [],
  onSelectRefund,
  companyInfo,
  currenciesList = [],
  onPrint,
  onClose,
  onOpenFullscreen,
  isFullscreen = false,
}) {
  const [scale, setScale] = useState(() => getResponsiveDefaultScale(isFullscreen));

  useEffect(() => {
    setScale(getResponsiveDefaultScale(isFullscreen));
  }, [isFullscreen]);

  if (!refund) return null;

  const zoomPercent = Math.round(scale * 100);
  const methodLabel = METHOD_LABELS[(refund.refund_method || '').toUpperCase()] || refund.refund_method || 'Refund';
  const activeReceiptNo = refund.receipt_number || `REF-${refund.id}`;

  const handleZoomOut = () => {
    setScale((prev) => Math.max(MIN_ZOOM, Math.round((prev - ZOOM_STEP) * 100) / 100));
  };

  const handleZoomIn = () => {
    setScale((prev) => Math.min(MAX_ZOOM, Math.round((prev + ZOOM_STEP) * 100) / 100));
  };

  const toolbar = (
    <div className="px-4 sm:px-5 py-3 bg-slate-800/95 border-b border-slate-700 flex flex-wrap items-center justify-between gap-3 print:hidden shrink-0">
      {/* Left: Live Indicator & Title */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
        <div className="min-w-0">
          <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
            {isFullscreen ? 'Refund Receipt PDF Viewer' : 'Live Refund Receipt Preview Canvas'}
          </div>
          <h4 className="font-bold text-white text-sm truncate">
            {methodLabel} Refund Receipt #{activeReceiptNo} — {applicant?.full_name || 'Applicant'}
          </h4>
        </div>
      </div>

      {/* Middle: Quick Refund Switcher (if multiple) */}
      {refunds.length > 1 && onSelectRefund && (
        <div className="flex flex-wrap items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-700/80">
          {refunds.map((r, idx) => {
            const isSelected = r.id === refund.id;
            const rLabel = METHOD_LABELS[(r.refund_method || '').toUpperCase()] || `Refund #${idx + 1}`;
            return (
              <button
                key={r.id || idx}
                type="button"
                onClick={() => onSelectRefund(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {rLabel} ({r.receipt_number || `REF-${r.id}`})
              </button>
            );
          })}
        </div>
      )}

      {/* Right: Smooth Zoom Controls + Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-0.5 text-xs text-slate-300 shadow-inner">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= MIN_ZOOM}
            className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Zoom Out (-10%)"
          >
            <MagnifyingGlassMinusIcon className="w-4 h-4" />
          </button>

          <div className="hidden md:flex items-center gap-0.5 px-1">
            {ZOOM_PRESETS.map((preset) => {
              const pct = Math.round(preset * 100);
              const isActive = Math.abs(scale - preset) < 0.01;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setScale(preset)}
                  className={`px-2 py-1 rounded-lg text-[11px] transition-all cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white font-bold shadow-xs'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800 font-medium'
                  }`}
                  title={`Set zoom to ${pct}%`}
                >
                  {pct}%
                </button>
              );
            })}
          </div>

          <div className="flex md:hidden items-center px-1">
            <select
              value={ZOOM_PRESETS.includes(scale) ? scale : ''}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) setScale(v);
              }}
              className="bg-slate-800 text-white text-xs font-bold rounded-lg px-2 py-1 focus:outline-none border border-slate-700"
              aria-label="Zoom Percentage"
            >
              {!ZOOM_PRESETS.includes(scale) && <option value="">{zoomPercent}%</option>}
              {ZOOM_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {Math.round(preset * 100)}%
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= MAX_ZOOM}
            className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Zoom In (+10%)"
          >
            <MagnifyingGlassPlusIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setScale(1)}
            className="ml-0.5 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-mono text-[11px] font-bold border-l border-slate-700 transition-colors cursor-pointer"
            title="Click to reset zoom to 100%"
          >
            {zoomPercent}%
          </button>
        </div>

        {!isFullscreen && onOpenFullscreen && (
          <button
            type="button"
            onClick={onOpenFullscreen}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            title="Open Full Screen Viewer"
          >
            <ArrowsPointingOutIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Full View</span>
          </button>
        )}

        <button
          type="button"
          onClick={onPrint || (() => window.print())}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-500 shadow transition-colors cursor-pointer"
        >
          <PrinterIcon className="w-4 h-4" />
          {isFullscreen ? 'Save as PDF / Print' : 'Print / PDF'}
        </button>

        {isFullscreen && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            title="Close Refund Viewer"
          >
            <XMarkIcon className="w-4 h-4" />
            Close
          </button>
        )}
      </div>
    </div>
  );

  const viewport = (
    <div
      className={`bg-slate-800 overflow-auto flex justify-start sm:justify-center items-start ${
        isFullscreen ? 'flex-1 p-3 sm:p-8' : 'p-3 sm:p-6 min-h-[380px] sm:min-h-[540px]'
      }`}
    >
      <div
        id={isFullscreen ? 'refund-preview-content' : undefined}
        style={{
          zoom: scale,
          transition: 'zoom 150ms ease-out',
        }}
        className="inline-flex flex-col items-center"
      >
        <RefundPrintView
          applicant={applicant}
          refund={refund}
          companyInfo={companyInfo}
          currenciesList={currenciesList}
        />
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 bg-slate-900 z-[999] flex flex-col overflow-hidden">
        {toolbar}
        {viewport}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-300 bg-slate-900 shadow-xl overflow-hidden">
      {toolbar}
      {viewport}
    </div>
  );
}
