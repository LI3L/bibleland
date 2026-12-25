import React, { useState } from 'react';
import { Download, Share, PlusSquare, Smartphone, CheckCircle2, X } from 'lucide-react';
import { usePwaInstall } from '../hooks/usePwaInstall';

interface InstallAppButtonProps {
  variant: 'banner' | 'button' | 'card';
}

const BANNER_DISMISSED_KEY = 'pwa-install-banner-dismissed';

const InstallAppButton: React.FC<InstallAppButtonProps> = ({ variant }) => {
  const { canPrompt, isInstalled, isIos, install } = usePwaInstall();
  const [showInstructions, setShowInstructions] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleInstallClick = async () => {
    if (canPrompt) {
      await install();
      return;
    }
    setShowInstructions(true);
  };

  const handleDismissBanner = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const instructionsModal = showInstructions && (
    <div
      onClick={() => setShowInstructions(false)}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        zIndex: 1000,
        direction: 'rtl',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          padding: '24px',
          width: '100%',
          maxWidth: '400px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          textAlign: 'right',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#451A03' }}>
            התקנת ארץ התנ״ך כאפליקציה
          </h3>
          <button
            onClick={() => setShowInstructions(false)}
            aria-label="סגירה"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#F2F2F7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#636366',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '0.95rem', color: '#636366', lineHeight: 1.5 }}>
          ניתן ליצור קיצור דרך ולהפעיל את האתר כאפליקציה עצמאית מהמסך הראשי:
        </p>

        {isIos ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#FFF4E5', padding: '12px', borderRadius: '14px' }}>
              <Share size={20} color="#C16200" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#2C2C2E' }}>
                1. לחץ על כפתור השיתוף בתחתית הדפדפן (Safari)
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#FFF4E5', padding: '12px', borderRadius: '14px' }}>
              <PlusSquare size={20} color="#C16200" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#2C2C2E' }}>
                2. גלול ובחר ״הוסף למסך הבית״ (Add to Home Screen)
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#FFF4E5', padding: '12px', borderRadius: '14px' }}>
              <CheckCircle2 size={20} color="#C16200" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#2C2C2E' }}>
                3. לחץ על ״הוסף״ בפינה העליונה
              </span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#FFF4E5', padding: '12px', borderRadius: '14px' }}>
              <Smartphone size={20} color="#C16200" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#2C2C2E' }}>
                <strong>בנייד (Chrome / Edge):</strong> פתח את תפריט הדפדפן (⋮) ובחר ״התקן אפליקציה״ או ״הוסף למסך הבית״.
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#FFF4E5', padding: '12px', borderRadius: '14px' }}>
              <Download size={20} color="#C16200" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#2C2C2E' }}>
                <strong>במחשב (Chrome / Edge):</strong> לחץ על סמל ההתקנה בשורת הכתובת למעלה, או בתפריט ⋮ ← ״שידור, שמירה ושיתוף״ ← ״התקן דף כאפליקציה״.
              </span>
            </div>
          </div>
        )}

        <button
          onClick={() => setShowInstructions(false)}
          className="btn-primary"
          style={{ width: '100%', padding: '12px', borderRadius: '14px', fontSize: '1rem' }}
        >
          הבנתי
        </button>
      </div>
    </div>
  );

  if (variant === 'banner') {
    if (isInstalled || dismissed || (!canPrompt && !isIos)) return null;

    return (
      <>
        <div
          style={{
            margin: '0 20px',
            maxWidth: '680px',
            width: 'calc(100% - 40px)',
            alignSelf: 'center',
            backgroundColor: '#FFF4E5',
            border: '1px solid #F3D19E',
            borderRadius: '20px',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 4px 12px rgba(193, 98, 0, 0.08)',
            direction: 'rtl',
          }}
        >
          <img
            src="/pwa-192x192.png"
            alt="ארץ התנ״ך"
            style={{ width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0 }}
          />
          <div style={{ flex: 1, textAlign: 'right', minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#451A03' }}>
              התקינו את ארץ התנ״ך
            </div>
            <div style={{ fontSize: '0.82rem', color: '#78350F', opacity: 0.9 }}>
              קיצור דרך מהיר למסך הבית וחוויית אפליקציה
            </div>
          </div>
          <button
            onClick={handleInstallClick}
            style={{
              backgroundColor: '#C16200',
              color: 'white',
              padding: '8px 14px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '0.88rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              flexShrink: 0,
            }}
          >
            <Download size={16} />
            התקנה
          </button>
          <button
            onClick={handleDismissBanner}
            aria-label="סגירת הודעת התקנה"
            style={{
              color: '#78350F',
              opacity: 0.65,
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>
        {instructionsModal}
      </>
    );
  }

  if (variant === 'button') {
    if (isInstalled || (!canPrompt && !isIos)) return null;

    return (
      <>
        <button
          onClick={handleInstallClick}
          style={{
            marginTop: '14px',
            width: '100%',
            maxWidth: '320px',
            padding: '12px 20px',
            borderRadius: '14px',
            backgroundColor: '#FFF4E5',
            border: '1px solid #F3D19E',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            fontSize: '0.98rem',
            fontWeight: 700,
            color: '#78350F',
            cursor: 'pointer',
          }}
        >
          <Download size={18} color="#C16200" />
          התקנת האפליקציה (קיצור דרך)
        </button>
        {instructionsModal}
      </>
    );
  }

  // variant === 'card' (for Profile page)
  if (isInstalled) {
    return (
      <div
        className="card"
        style={{
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          backgroundColor: '#F0FDF4',
          borderColor: '#BBF7D0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <CheckCircle2 size={22} color="#059669" />
          <div>
            <div style={{ fontWeight: 800, color: '#065F46', fontSize: '1rem' }}>
              האפליקציה מותקנת
            </div>
            <div style={{ fontSize: '0.85rem', color: '#047857' }}>
              אתם משתמשים בארץ התנ״ך במצב אפליקציה
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className="card"
        style={{
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          backgroundColor: '#FFF4E5',
          borderColor: '#F3D19E',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
          <img
            src="/pwa-192x192.png"
            alt="ארץ התנ״ך"
            style={{ width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0 }}
          />
          <div>
            <div style={{ fontWeight: 800, color: '#451A03', fontSize: '1rem' }}>
              התקנת האפליקציה
            </div>
            <div style={{ fontSize: '0.85rem', color: '#78350F' }}>
              הוסיפו קיצור דרך למסך הבית לגישה מהירה
            </div>
          </div>
        </div>
        <button
          onClick={handleInstallClick}
          className="btn-primary"
          style={{
            padding: '10px 16px',
            borderRadius: '12px',
            fontSize: '0.92rem',
            flexShrink: 0,
          }}
        >
          <Download size={16} />
          התקנה
        </button>
      </div>
      {instructionsModal}
    </>
  );
};

export default InstallAppButton;
