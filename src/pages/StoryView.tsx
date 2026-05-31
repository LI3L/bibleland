import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { 
  HelpCircle, 
  MessageSquare, 
  Map as MapIcon, 
  Headphones,
  Info,
  X,
  Calendar
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useActivity } from '../hooks/useActivity';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { createNikkudInsensitiveRegex, stripNikkud } from '../utils/hebrew';

type TabType = 'text' | 'background' | 'glossary' | 'interpretation' | 'timeline' | 'map';

interface GlossaryItem {
  word: string;
  meaning: string;
}

interface Story {
  id: string;
  title: string;
  reference: string;
  text: string;
  summary: string;
  background: string;
  timeline: string;
  interpretation: string;
  glossary: GlossaryItem[];
  mapLocation: {
    lat: number;
    lng: number;
    name: string;
  };
}

const StoryView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { logActivity } = useActivity();
  const [activeTab, setActiveTab] = useState<TabType>('text');
  const [hoveredWord, setHoveredWord] = useState<{ word: string; meaning: string; x: number; y: number } | null>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    
    // Use onSnapshot for real-time updates while editing
    const unsubscribe = onSnapshot(doc(db, 'stories', id), (docSnap) => {
      if (docSnap.exists()) {
        const storyData = { id: docSnap.id, ...docSnap.data() } as Story;
        setStory(storyData);
        logActivity('CONTENT_READ', { storyId: id, storyTitle: storyData.title });
      } else {
        setStory(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [id, logActivity]);

  const handleWordClick = useCallback((e: React.MouseEvent, word: string, meaning: string) => {
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const containerRect = textContainerRef.current?.getBoundingClientRect();
    
    if (containerRect) {
      setHoveredWord({
        word,
        meaning,
        x: rect.left + rect.width / 2 - containerRect.left,
        y: rect.top - containerRect.top - 10
      });
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = () => setHoveredWord(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  if (loading) return (
    <div className="page-container">
      <PageHeader title="טוען..." />
      <div style={{ textAlign: 'center', padding: '40px' }}>טוען סיפור...</div>
    </div>
  );

  if (!story) return (
    <div className="page-container">
      <PageHeader title="לא נמצא" />
      <div style={{ padding: '20px', textAlign: 'center' }}>הסיפור לא נמצא</div>
    </div>
  );

  const tabs: { id: TabType; label: string; icon: React.ReactNode; color: string; bgColor: string }[] = [
    { id: 'background', label: 'רקע כללי', icon: <Info size={18} />, color: '#2563EB', bgColor: '#EFF6FF' },
    { id: 'timeline', label: 'ציר הזמן', icon: <Calendar size={18} />, color: '#DC2626', bgColor: '#FEF2F2' },
    { id: 'interpretation', label: 'פרשנות', icon: <MessageSquare size={18} />, color: '#059669', bgColor: '#F0FDF4' },
    { id: 'glossary', label: 'ביאור מילים', icon: <HelpCircle size={18} />, color: '#D97706', bgColor: '#FFFBEB' },
    { id: 'map', label: 'מקום במפה', icon: <MapIcon size={18} />, color: '#7C3AED', bgColor: '#F5F3FF' },
  ];

  const renderTextWithGlossary = (text: string) => {
    if (!story.glossary || story.glossary.length === 0) return [text];
    
    let parts: (string | React.ReactNode)[] = [text];
    
    // Sort glossary by length descending to match longer phrases first
    const sortedGlossary = [...story.glossary].sort((a, b) => b.word.length - a.word.length);
    
    sortedGlossary.forEach(({ word, meaning }) => {
      const newParts: (string | React.ReactNode)[] = [];
      const regex = createNikkudInsensitiveRegex(word);
      const strippedWord = stripNikkud(word);
      
      parts.forEach(part => {
        if (typeof part !== 'string') {
          newParts.push(part);
          return;
        }

        const split = part.split(regex);
        
        split.forEach((subPart, i) => {
          // Check if subPart matches the glossary word (ignoring nikkud)
          if (stripNikkud(subPart) === strippedWord && subPart !== '') {
            newParts.push(
              <span 
                key={`${word}-${i}-${subPart}`}
                onClick={(e) => handleWordClick(e, subPart, meaning)}
                style={{ 
                  color: '#D97706', 
                  borderBottom: '2px dashed #D97706', 
                  cursor: 'pointer',
                  fontWeight: 800,
                  display: 'inline-block'
                }}
              >
                {subPart}
              </span>
            );
          } else if (subPart !== '') {
            newParts.push(subPart);
          }
        });
      });
      parts = newParts;
    });

    return parts;
  };

  const renderExpandedContent = () => {
    if (activeTab === 'text') return null;

    const currentTab = tabs.find(t => t.id === activeTab);
    if (!currentTab) return null;

    return (
      <div style={{ 
        backgroundColor: currentTab.bgColor, 
        borderRadius: 'var(--radius-lg)', 
        padding: '20px',
        border: `1px solid ${currentTab.color}30`,
        marginTop: '16px',
        position: 'relative'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: currentTab.color, fontWeight: 800 }}>
            {currentTab.icon}
            <span>{currentTab.label}</span>
          </div>
          <button 
            onClick={() => setActiveTab('text')}
            style={{ fontSize: '0.875rem', color: '#8E8E93', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none' }}
          >
            סגור
            <X size={16} />
          </button>
        </div>
        
        <div style={{ fontSize: '1rem', lineHeight: '1.6', color: '#3A3A3C' }}>
          {activeTab === 'background' && story.background}
          {activeTab === 'glossary' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {story.glossary.map((item, idX) => (
                <div key={idX}>
                  <span style={{ fontWeight: 800, color: currentTab.color }}>{item.word}: </span>
                  <span>{item.meaning}</span>
                </div>
              ))}
            </div>
          )}
          {activeTab === 'interpretation' && story.interpretation}
          {activeTab === 'timeline' && story.timeline}
          {activeTab === 'map' && (
            <div>
              <p>מיקום: {story.mapLocation?.name}</p>
              <div style={{ 
                width: '100%', height: '120px', backgroundColor: '#E5E5EA', borderRadius: 'var(--radius-md)',
                marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>תצוגת מפה (דימוי)</div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="page-container">
      <PageHeader title={story.title}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button 
            style={{ 
              padding: '8px 16px', 
              borderRadius: '12px', 
              backgroundColor: '#1C1C1E', 
              color: 'white', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              fontWeight: 600, 
              fontSize: '0.9rem',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <Headphones size={18} />
            האזן
          </button>
        </div>
      </PageHeader>

      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0 -20px' }} />

      <div style={{ 
        display: 'flex', 
        gap: '10px', 
        overflowX: 'auto', 
        margin: '0 -20px',
        padding: '0 20px 8px 20px'
      }} className="no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(activeTab === tab.id ? 'text' : tab.id)}
            style={{
              padding: '10px 18px',
              borderRadius: '100px',
              backgroundColor: activeTab === tab.id ? tab.color : '#F2F2F7',
              color: activeTab === tab.id ? 'white' : 'var(--text-secondary)',
              fontWeight: 800,
              fontSize: '0.9375rem',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              border: activeTab === tab.id ? `1px solid ${tab.color}` : '1px solid transparent'
            }}
          >
            {tab.label}
            {tab.icon}
          </button>
        ))}
      </div>

      {renderExpandedContent()}

      <div 
        ref={textContainerRef}
        style={{ 
          marginTop: '24px',
          padding: '0 10px',
          fontSize: '2rem', 
          lineHeight: '1.6', 
          textAlign: 'center',
          fontFamily: "'Assistant', sans-serif",
          fontWeight: 600,
          color: '#1C1C1E',
          position: 'relative'
        }}
      >
        {/* Tooltip Popup */}
        {hoveredWord && (
          <div style={{ 
            position: 'absolute',
            left: `${hoveredWord.x}px`,
            top: `${hoveredWord.y}px`,
            transform: 'translate(-50%, -100%)',
            backgroundColor: '#1C1C1E',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '12px',
            fontSize: '1rem',
            fontWeight: 600,
            zIndex: 1000,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            animation: 'fadeInUp 0.2s ease'
          }}>
            <div style={{ fontWeight: 800, color: '#D97706', marginBottom: '2px' }}>{hoveredWord.word}</div>
            {hoveredWord.meaning}
            <div style={{ 
              position: 'absolute',
              bottom: '-6px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '0',
              height: '0',
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderTop: '6px solid #1C1C1E'
            }} />
          </div>
        )}

        {story.text.split('...').map((part, i) => (
          <p key={i} style={{ marginBottom: '16px' }}>
            {renderTextWithGlossary(part)}
            {i === 0 ? '...' : ''}
          </p>
        ))}
      </div>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translate(-50%, -90%); }
          to { opacity: 1; transform: translate(-50%, -100%); }
        }
      `}</style>
    </div>
  );
};

export default StoryView;
