import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { EllipsisVerticalIcon } from '@heroicons/react/24/outline';

export default function ActionMenu({ items = [], label = 'More actions' }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  const visibleItems = items.filter(Boolean);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const handleScrollOrResize = () => setOpen(false);

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  const toggleMenu = (e) => {
    e.stopPropagation();
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuWidth = 192;
      const estimatedHeight = visibleItems.length * 38 + 12;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < estimatedHeight && rect.top > estimatedHeight
          ? rect.top - estimatedHeight - 6
          : rect.bottom + 6;
      const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
      setCoords({ top, left });
    }
    setOpen((prev) => !prev);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggleMenu}
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200/80 bg-white transition-colors cursor-pointer shrink-0"
        title={label}
        aria-label={label}
        aria-expanded={open}
      >
        <EllipsisVerticalIcon className="w-4 h-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: `${coords.top}px`, left: `${coords.left}px`, width: '192px' }}
            className="fixed z-[9998] bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 text-xs font-semibold text-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            {visibleItems.map((item, idx) => {
              const Icon = item.icon;
              const toneClass =
                item.tone === 'danger'
                  ? 'text-red-600 hover:bg-red-50'
                  : item.tone === 'warning'
                  ? 'text-amber-700 hover:bg-amber-50'
                  : item.tone === 'success'
                  ? 'text-emerald-700 hover:bg-emerald-50'
                  : 'text-slate-700 hover:bg-slate-50';

              return (
                <button
                  key={item.key || idx}
                  type="button"
                  disabled={item.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    item.onClick?.(e);
                  }}
                  className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${toneClass}`}
                >
                  {Icon && <Icon className="w-4 h-4 shrink-0" />}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
