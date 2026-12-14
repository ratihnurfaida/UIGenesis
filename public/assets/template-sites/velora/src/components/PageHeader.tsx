import { PageRoute } from '../types/store';

interface PageHeaderProps {
  title: string;
  onNavigateHome: () => void;
  currentPage?: PageRoute;
}

export function PageHeader({ title, onNavigateHome }: PageHeaderProps) {
  return (
    <div className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
          {title}
        </h1>
        <nav aria-label="Breadcrumb" className="text-xs sm:text-sm flex items-center gap-2">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-[#1E40AF] font-medium hover:underline cursor-pointer"
          >
            Home
          </button>
          <span className="text-[#94A3B8]" aria-hidden="true">
            /
          </span>
          <span className="text-[#475569] font-medium">{title}</span>
        </nav>
      </div>
    </div>
  );
}
