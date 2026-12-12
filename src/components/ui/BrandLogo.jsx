import { Building2 } from 'lucide-react';

export function BrandLogo({ dark = false, compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-navy-800 text-white shadow-soft">
        <Building2 className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
            NILAYA
          </div>
          <div className={`text-[10px] font-medium tracking-wider uppercase ${dark ? 'text-slate-300' : 'text-slate-500'}`}>
            A Place to Belong
          </div>
        </div>
      )}
    </div>
  );
}
