import React from 'react';
import { createPortal } from 'react-dom';
import { PhotoIcon, CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';

export default function BrandImagePickerModal({
  isOpen,
  onClose,
  selectedUrl,
  onSelect,
  companyInfo,
  companyLogos = [],
}) {
  if (!isOpen) return null;

  const resolveUrl = (img) => {
    if (!img || typeof img !== 'string') return '';
    const trimmed = img.trim();
    if (!trimmed) return '';
    return trimmed.startsWith('http') || trimmed.startsWith('data:') || trimmed.startsWith('/')
      ? trimmed
      : `https://res.cloudinary.com/prfvuhln/${trimmed}`;
  };

  // Build deduplicated list from System Settings -> Company Logo & Brand Variations
  const primaryAssets = [
    companyInfo?.company_signature
      ? {
          id: 'core-signature',
          title: 'Official Signature / Seal',
          category: 'Core Branding',
          url: resolveUrl(companyInfo.company_signature),
        }
      : null,
    companyInfo?.company_logo
      ? {
          id: 'core-logo',
          title: 'Primary Header Logo',
          category: 'Core Branding',
          url: resolveUrl(companyInfo.company_logo),
        }
      : null,
    companyInfo?.favicon
      ? {
          id: 'core-favicon',
          title: 'Favicon / Tab Icon',
          category: 'Core Branding',
          url: resolveUrl(companyInfo.favicon),
        }
      : null,
  ].filter(Boolean);

  const variationAssets = (Array.isArray(companyLogos) ? companyLogos : [])
    .filter((item) => Boolean(item?.image))
    .map((item) => ({
      id: `var-${item.id}`,
      title: item.title || `Logo Variation #${item.serial_number ?? item.id}`,
      category: `SL #${item.serial_number ?? 1}`,
      url: resolveUrl(item.image),
    }));

  const allAssets = [...primaryAssets, ...variationAssets];

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[10000] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
              <PhotoIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Select Authorized Signature &amp; Seal Image
              </h3>
              <p className="text-xs text-slate-500">
                Choose an image from System Settings → Company Logo &amp; Brand Variations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
            title="Close"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {allAssets.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <PhotoIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-600">
                No brand images found in System Settings.
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Upload logos or signatures under System Settings → Company Logo &amp; Brand Variations first.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {allAssets.map((asset) => {
                const isSelected = selectedUrl === asset.url;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset.url);
                      onClose();
                    }}
                    className={`group text-left rounded-xl border-2 p-3 transition-all flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="relative h-24 w-full bg-slate-100 rounded-lg border border-slate-200/80 flex items-center justify-center p-2 overflow-hidden mb-2.5">
                      <img
                        src={asset.url}
                        alt={asset.title}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 bg-blue-600 text-white rounded-full p-0.5 shadow">
                          <CheckCircleIcon className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 mb-1">
                        {asset.category}
                      </span>
                      <p className="text-xs font-bold text-slate-800 line-clamp-1" title={asset.title}>
                        {asset.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between shrink-0">
          <div>
            {selectedUrl && (
              <button
                type="button"
                onClick={() => {
                  onSelect('');
                  onClose();
                }}
                className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
              >
                Clear Selected Image
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
