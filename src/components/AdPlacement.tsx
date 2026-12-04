import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isSafeLogoUrl } from '../lib/editorialService';
import { AdSlotRecord } from '../types/editorial';

interface AdPlacementProps {
  slot: AdSlotRecord;
  compact?: boolean;
  preview?: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdPlacement({
  slot,
  compact = false,
  preview = false,
}: AdPlacementProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [slot.logoUrl]);

  useEffect(() => {
    if (
      (slot.enabled || preview) &&
      slot.adType === 'adsense' &&
      slot.adsenseClientId &&
      slot.adsenseSlotId
    ) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // AdSense script loads only when configured on production domain
      }
    }
  }, [slot.enabled, slot.adType, slot.adsenseClientId, slot.adsenseSlotId, preview]);

  if (!slot.enabled && !preview) {
    return null;
  }

  if (slot.adType === 'adsense') {
    if (!slot.adsenseClientId || !slot.adsenseSlotId) {
      return preview ? (
        <aside className="border border-dashed border-stone-300 bg-[#f4f0e8]/70 px-4 py-4 text-center text-xs text-stone-500">
          Enter your Google AdSense Publisher ID and Ad Unit Slot ID to preview.
        </aside>
      ) : null;
    }
    return (
      <aside
        aria-label="Advertisement"
        className="my-6 border border-stone-200 bg-[#f4f0e8]/70 px-4 py-3 text-center"
      >
        <p className="text-[11px] uppercase tracking-widest text-stone-400 mb-2">
          Advertisement
        </p>
        <ins
          className="adsbygoogle block"
          data-ad-client={slot.adsenseClientId}
          data-ad-slot={slot.adsenseSlotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  const safeHref = /^https?:\/\//i.test(slot.targetUrl) ? slot.targetUrl : '';
  const trimmedLogo = (slot.logoUrl || '').trim();
  const safeLogoUrl =
    trimmedLogo && isSafeLogoUrl(trimmedLogo) && !logoFailed ? trimmedLogo : '';

  const isMyntra =
    /myntra|myntr\.it/i.test(slot.targetUrl) ||
    /myntra/i.test(slot.sponsorLabel) ||
    /myntra/i.test(slot.headline);

  return (
    <aside
      aria-label="Sponsored placement"
      className={`border border-stone-300 bg-white shadow-[0_1px_0_rgba(28,25,23,0.06)] ${
        preview ? 'my-0' : compact ? 'px-4 py-3.5 my-5' : 'px-6 py-5 my-8'
      } ${preview ? 'px-4 py-3.5' : ''}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          {safeLogoUrl ? (
            <div
              className={`shrink-0 flex items-center justify-center border border-stone-200 bg-white overflow-hidden p-1 ${
                compact || preview ? 'w-14 h-14' : 'w-16 h-16'
              }`}
            >
              <img
                src={safeLogoUrl}
                alt={`${slot.sponsorLabel || 'Sponsor'} logo`}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className={`shrink-0 flex flex-col items-center justify-center border ${
                compact || preview ? 'w-12 h-12' : 'w-14 h-14'
              } ${
                isMyntra
                  ? 'bg-[#fff1f4] border-[#fda4af] text-[#e11d48]'
                  : 'bg-[#f4f0e8] border-stone-300 text-[#1c1917]'
              }`}
            >
              <span className="font-serif text-lg font-extrabold leading-none">
                {isMyntra ? 'M' : (slot.sponsorLabel || 'P').charAt(0).toUpperCase()}
              </span>
              <span className="text-[9px] uppercase tracking-widest font-semibold mt-0.5">
                {isMyntra ? 'Myntra' : 'Partner'}
              </span>
            </div>
          )}

          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-widest text-[#9a3412] font-semibold mb-1">
              Sponsored · {slot.sponsorLabel || 'Partner'}
            </p>
            <p
              className={`font-serif font-bold text-[#1c1917] leading-snug ${
                compact || preview ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
              }`}
            >
              {slot.headline || 'Sponsorship Headline'}
            </p>
            {slot.description && (
              <p className="text-xs text-stone-600 mt-1 max-w-2xl">
                {slot.description}
              </p>
            )}
          </div>
        </div>

        {safeHref && (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 self-start sm:self-center ${
              isMyntra
                ? 'bg-[#e11d48] text-white hover:bg-[#be123c]'
                : 'bg-[#1c1917] text-white hover:bg-stone-800'
            }`}
          >
            <span>{slot.ctaText || 'Visit Partner'}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </aside>
  );
}
