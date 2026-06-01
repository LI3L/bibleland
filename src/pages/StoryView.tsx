import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { 
  HelpCircle, 
  MessageSquare, 
  Headphones,
  Info,
  X,
  Calendar,
  Plus,
  Minus
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useActivity } from '../hooks/useActivity';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { createNikkudInsensitiveRegex, stripNikkud } from '../utils/hebrew';
import parse from 'html-react-parser';
import DOMPurify from 'dompurify';

type TabType = 'text' | 'background' | 'glossary' | 'interpretation' | 'timeline';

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
}

const StoryView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { logActivity } = useActivity();
  const [activeTab, setActiveTab] = useState<TabType>('text');
  const [hoveredWord, setHoveredWord] = useState<{ word: string; meaning: string; x: number; y: number; shiftX: number } | null>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [textSizeMultiplier, setTextSizeMultiplier] = useState(1);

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
      const TOOLTIP_WIDTH = 280;
      const padding = 20;
      
      let viewportX = rect.left + rect.width / 2;
      let shiftX = 0;
      
      if (viewportX - TOOLTIP_WIDTH / 2 < padding) {
         shiftX = padding - (viewportX - TOOLTIP_WIDTH / 2);
      } else if (viewportX + TOOLTIP_WIDTH / 2 > window.innerWidth - padding) {
         shiftX = (window.innerWidth - padding) - (viewportX + TOOLTIP_WIDTH / 2);
      }

      setHoveredWord({
        word,
        meaning,
        x: viewportX - containerRect.left,
        y: rect.top - containerRect.top - 10,
        shiftX,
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
  ];

  const renderTextWithGlossary = (text: string) => {
    if (!story.glossary || story.glossary.length === 0) return [text];
    
    let parts: (string | React.ReactNode)[] = [text];
    let keyIndex = 0;
    
    // Sort glossary by length descending to match longer phrases first
    const sortedGlossary = [...story.glossary].sort((a, b) => b.word.length - a.word.length);
    
    sortedGlossary.forEach(({ word, meaning }) => {
      const newParts: (string | React.ReactNode)[] = [];
      const regex = createNikkudInsensitiveRegex(word);
      const strippedWord = stripNikkud(word);
      
      parts.forEach((part) => {
        if (typeof part !== 'string') {
          newParts.push(part);
          return;
        }

        const split = part.split(regex);
        
        split.forEach((subPart) => {
          // Check if subPart matches the glossary word (ignoring nikkud)
          if (stripNikkud(subPart) === strippedWord && subPart !== '') {
            newParts.push(
              <span 
                key={`glossary-${keyIndex++}`}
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

  const renderRichText = (htmlContent: string) => {
    if (!htmlContent) return null;
    
    // Clean the HTML
    const cleanHTML = DOMPurify.sanitize(htmlContent);
    
    // Parse and replace text nodes and inline styles
    return parse(cleanHTML, {
      replace: (domNode: any) => {
        // Adjust inline font-sizes from rich text editors so they scale with textSizeMultiplier
        if (domNode.type === 'tag' && domNode.attribs && domNode.attribs.style) {
          domNode.attribs.style = domNode.attribs.style.replace(
            /font-size\s*:\s*([0-9.]+)(px|pt|em|rem);?/gi,
            (_: string, val: string, unit: string) => {
              return `font-size: ${parseFloat(val) * textSizeMultiplier}${unit};`;
            }
          );
        }

        // If the node is a Text node and has some non-whitespace content
        if (domNode.type === 'text' && domNode.data.trim() !== '') {
          return <>{renderTextWithGlossary(domNode.data)}</>;
        }
      }
    });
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
        
        <div style={{ fontSize: `${1 * textSizeMultiplier}rem`, lineHeight: '1.6', color: '#3A3A3C' }} className="rich-text-content">
          {activeTab === 'background' && renderRichText(story.background)}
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
          {activeTab === 'interpretation' && renderRichText(story.interpretation)}
          {activeTab === 'timeline' && renderRichText(story.timeline)}
        </div>
      </div>
    );
  };

  return (
    <div className="page-container" style={{ paddingBottom: '100px' }}>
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
          fontSize: `${2 * textSizeMultiplier}rem`, 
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
            transform: `translate(calc(-50% + ${hoveredWord.shiftX}px), -100%)`,
            backgroundColor: '#1C1C1E',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '12px',
            fontSize: '1rem',
            fontWeight: 600,
            zIndex: 1000,
            whiteSpace: 'normal',
            width: '280px',
            maxWidth: 'calc(100vw - 40px)',
            wordWrap: 'break-word',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            animation: 'fadeInUp 0.2s ease',
            textAlign: 'right'
          }}>
            <div style={{ fontWeight: 800, color: '#D97706', marginBottom: '2px' }}>{hoveredWord.word}</div>
            {hoveredWord.meaning}
            <div style={{ 
              position: 'absolute',
              bottom: '-6px',
              left: `calc(50% - ${hoveredWord.shiftX}px)`,
              transform: 'translateX(-50%)',
              width: '0',
              height: '0',
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderTop: '6px solid #1C1C1E'
            }} />
          </div>
        )}

        <div className="rich-text-content">
          {renderRichText(story.text)}
        </div>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translate(-50%, -90%); }
          to { opacity: 1; transform: translate(-50%, -100%); }
        }
        
        .rich-text-content p {
          margin-bottom: 16px;
        }
        
        .rich-text-content ul, .rich-text-content ol {
          margin-right: 20px;
          margin-bottom: 16px;
          padding-right: 20px;
        }
        
        .rich-text-content img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
        }
      `}</style>

      {/* Edge-Attached Text Size Controls */}
      <div style={{
        position: 'fixed',
        bottom: '20%',
        left: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        backgroundColor: 'rgba(28, 28, 30, 0.85)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        padding: '8px 4px',
        borderTopRightRadius: '20px',
        borderBottomRightRadius: '20px',
        boxShadow: '4px 4px 16px rgba(0,0,0,0.15)',
        zIndex: 900,
        border: '1px solid rgba(255,255,255,0.1)',
        borderLeft: 'none'
      }}>
        <button 
          onClick={() => setTextSizeMultiplier(m => Math.min(m + 0.15, 2.5))}
          style={{ width: '40px', height: '40px', borderRadius: '16px', backgroundColor: 'transparent', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', transition: 'background-color 0.2s' }}
          onMouseDown={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.15)'}
          onMouseUp={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          aria-label="הגדל טקסט"
        >
          <Plus size={22} strokeWidth={2.5} />
        </button>
        <div style={{ height: '1px', width: '24px', backgroundColor: 'rgba(255,255,255,0.15)', margin: '0 auto' }} />
        <button 
          onClick={() => setTextSizeMultiplier(m => Math.max(m - 0.15, 0.6))}
          style={{ width: '40px', height: '40px', borderRadius: '16px', backgroundColor: 'transparent', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', transition: 'background-color 0.2s' }}
          onMouseDown={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.15)'}
          onMouseUp={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          aria-label="הקטן טקסט"
        >
          <Minus size={22} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};

export default StoryView;
