// Универсальная модалка для Лидерборда / Истории.
// Через Portal — иначе залипает в sticky TopBar.

import { createPortal } from 'react-dom';

type Props = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

export function PanelModal({ title, onClose, children }: Props) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-[#1a1a2e] text-[#1a1a2e] dark:text-white rounded-3xl max-w-md w-full h-[92vh] sm:h-auto sm:max-h-[88vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/5 dark:border-white/10 shrink-0">
          <h2 className="font-bold text-lg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-xl"
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1 min-h-0">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
