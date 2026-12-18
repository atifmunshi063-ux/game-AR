import React, { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { tryEnterFullscreenAndLockLandscape } from '../ar/cameraController';

export const RotateDeviceOverlay: React.FC = () => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleLockClick = async () => {
    const res = await tryEnterFullscreenAndLockLandscape();
    if (!res.locked) {
      setStatusMsg(res.message);
    }
  };

  return (
    <div
      data-testid="rotate-device-overlay"
      className="fixed inset-0 z-50 bg-[#080A0F] flex flex-col items-center justify-center p-6 text-center safe-area-hud"
    >
      {/* Animated Rotating-Phone Illustration */}
      <div className="relative w-32 h-32 flex items-center justify-center mb-6">
        <div className="absolute inset-2 rounded-full border border-[#00D9FF]/25" />
        <svg
          viewBox="0 0 80 80"
          className="w-20 h-20 animate-rotate-phone"
          aria-hidden="true"
        >
          <rect
            x="24"
            y="10"
            width="32"
            height="60"
            rx="6"
            fill="#101520"
            stroke="#00D9FF"
            strokeWidth="2.5"
          />
          <rect x="29" y="18" width="22" height="40" rx="2" fill="#080A0F" />
          <circle cx="40" cy="64" r="2.2" fill="#FF3B5C" />
          <path
            d="M35 38 L40 33 L45 38 M40 33 L40 46"
            stroke="#00D9FF"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="text-xs font-mono-tabular tracking-[0.22em] text-[#00D9FF] uppercase mb-2">
        Landscape Mode Required
      </div>
      <h2 className="font-display text-2xl font-bold text-white tracking-wide">
        ROTATE YOUR DEVICE
      </h2>
      <p className="mt-2.5 text-sm text-[#9AA3B2] max-w-xs leading-relaxed">
        Reality Strike is built for horizontal two-handed AR combat. Rotate your phone to landscape to continue.
      </p>

      <button
        type="button"
        onClick={handleLockClick}
        className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#111827] hover:bg-[#192338] border border-[#00D9FF]/45 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
      >
        <Maximize2 className="w-4 h-4 text-[#00D9FF]" />
        <span>Fullscreen &amp; Rotate</span>
      </button>

      {statusMsg && (
        <p className="mt-3 text-xs text-[#9AA3B2] max-w-xs">{statusMsg}</p>
      )}
    </div>
  );
};
