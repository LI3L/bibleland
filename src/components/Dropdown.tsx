import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp, Check } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface DropdownProps {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const Dropdown: React.FC<DropdownProps> = ({ label, options, value, onChange, placeholder = 'בחר...', disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(o => o.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} style={{ position: 'relative', width: '100%', zIndex: isOpen ? 20 : 1 }}>
      <div 
        onClick={() => !disabled && setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderRadius: '12px',
          backgroundColor: disabled ? '#F2F2F7' : '#F8F9FA',
          border: '1px solid #E5E5EA',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.7 : 1
        }}
      >
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#8E8E93' }}>{label}:</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 800, color: selectedOption ? '#1C1C1E' : '#8E8E93' }}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {isOpen ? <ChevronUp size={16} color="#8E8E93" /> : <ChevronDown size={16} color="#8E8E93" />}
        </div>
      </div>

      {isOpen && !disabled && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          zIndex: 100,
          marginTop: '4px',
          padding: '8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          maxHeight: '250px',
          overflowY: 'auto'
        }}>
          {options.length === 0 ? (
            <div style={{ padding: '12px 16px', color: '#8E8E93', textAlign: 'center', fontSize: '0.9rem' }}>
              אין אפשרויות זמינות
            </div>
          ) : (
            options.map((option) => (
              <div 
                key={option.value}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(option.value);
                  setIsOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  backgroundColor: value === option.value ? '#FFF4E5' : 'transparent',
                  cursor: 'pointer',
                  fontWeight: value === option.value ? 800 : 600,
                  color: value === option.value ? '#C16200' : '#1C1C1E',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (value !== option.value) e.currentTarget.style.backgroundColor = '#F8F9FA';
                }}
                onMouseLeave={(e) => {
                  if (value !== option.value) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <span>{option.label}</span>
                {value === option.value && <Check size={16} />}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
