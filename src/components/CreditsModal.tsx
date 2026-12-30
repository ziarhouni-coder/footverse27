import React from 'react';
import { X, ShieldCheck } from 'lucide-react';
import type { LanguageCode } from '../shared/types';
import { t } from '../i18n/translations';
import { getClubTeams, getNationalTeams } from '../shared/teamsData';

interface CreditsModalProps {
  lang: LanguageCode;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ lang, onClose }) => {
  const clubCount = getClubTeams().length;
  const nationCount = getNationalTeams().length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-lg bg-[#11161D] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0D1218]">
          <h2 className="font-display font-bold text-lg tracking-tight">{t(lang, 'credits.title')}</h2>
          <button
            onClick={onClose}
            aria-label="Close credits"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 transition text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[#3BE477] text-xs font-bold uppercase tracking-widest">
              <ShieldCheck className="w-4 h-4" />
              FootVerse 27
            </div>
            <h3 className="font-display font-extrabold text-2xl tracking-tight">{t(lang, 'credits.version')}</h3>
            <p className="text-xs text-white/60">{t(lang, 'credits.tagline')}</p>
          </div>

          <div className="space-y-3 text-xs">
            <CreditRow label={t(lang, 'credits.dev')} value={t(lang, 'credits.devValue')} />
            <CreditRow label={t(lang, 'credits.engine')} value={t(lang, 'credits.engineValue')} />
            <CreditRow
              label={t(lang, 'credits.database')}
              value={`${clubCount} Clubs · ${nationCount} National Teams · ${t(lang, 'credits.databaseValue').split('·').pop()?.trim() ?? ''}`}
            />
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-white/45 font-bold">{t(lang, 'credits.thanks')}</div>
              <p className="text-white/75 leading-relaxed">{t(lang, 'credits.thanksValue')}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end px-5 py-3.5 border-t border-white/10 bg-[#0D1218]">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#1DB954] hover:bg-[#19a64b] text-black font-bold text-sm transition cursor-pointer"
          >
            {t(lang, 'credits.close')}
          </button>
        </div>
      </div>
    </div>
  );
};

function CreditRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
      <div className="text-[10px] uppercase tracking-wider text-white/45 font-bold">{label}</div>
      <div className="text-white/90 font-medium mt-0.5">{value}</div>
    </div>
  );
}
