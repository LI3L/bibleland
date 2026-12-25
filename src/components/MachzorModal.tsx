import React, { useState } from 'react';
import { Hash, CheckCircle2 } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

const MachzorModal: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [machzorInput, setMachzorInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '');
    setMachzorInput(digitsOnly);
    if (error) setError(null);
  };

  const parsedValue = Number(machzorInput);
  const isValid = machzorInput.length > 0 && Number.isInteger(parsedValue) && parsedValue >= 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!isValid) {
      setError('יש להזין מספר מחזור שלם (1 ומעלה)');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        machzor: parsedValue,
      });
      await refreshProfile();
    } catch (err) {
      console.error('Failed to save machzor:', err);
      setError('שגיאה בשמירת המחזור. נסה שוב.');
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(28, 28, 30, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      dir="rtl"
    >
      <form
        onSubmit={handleSubmit}
        className="card"
        style={{
          width: '100%',
          maxWidth: '400px',
          padding: '32px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.25)',
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              backgroundColor: '#FFF4E5',
              color: '#C16200',
              padding: '16px',
              borderRadius: '20px',
              display: 'flex',
            }}
          >
            <Hash size={32} />
          </div>
        </div>

        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#451A03', margin: '0 0 8px 0' }}>
            עדכון מספר מחזור
          </h2>
          <p style={{ color: '#8E8E93', fontWeight: 600, fontSize: '0.95rem', margin: 0, lineHeight: 1.5 }}>
            כדי להמשיך להשתמש במערכת, יש להזין את מספר המחזור שלך (לדוגמה: 6)
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'right' }}>
          <label htmlFor="machzor-popup-input" style={{ fontSize: '0.9rem', fontWeight: 700, color: '#451A03' }}>
            מחזור
          </label>
          <input
            id="machzor-popup-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="לדוגמה: 6"
            value={machzorInput}
            onChange={handleChange}
            autoFocus
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: '14px',
              border: error ? '2px solid #DC2626' : '2px solid #E5E5EA',
              fontSize: '1.25rem',
              fontWeight: 800,
              textAlign: 'center',
              outline: 'none',
              boxSizing: 'border-box',
              color: '#1C1C1E',
            }}
          />
          {error && (
            <span style={{ color: '#DC2626', fontSize: '0.85rem', fontWeight: 600 }}>{error}</span>
          )}
        </div>

        <button
          type="submit"
          disabled={!isValid || saving}
          style={{
            backgroundColor: !isValid || saving ? '#E5E5EA' : '#C16200',
            color: 'white',
            padding: '16px',
            borderRadius: '16px',
            fontWeight: 800,
            fontSize: '1.1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            border: 'none',
            cursor: !isValid || saving ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <CheckCircle2 size={20} />
          {saving ? 'שומר...' : 'שמירה והמשך'}
        </button>
      </form>
    </div>
  );
};

export default MachzorModal;
