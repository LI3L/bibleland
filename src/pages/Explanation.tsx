import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, RefreshCw, Trophy, BookOpen } from 'lucide-react';

const Explanation: React.FC = () => {
  const navigate = useNavigate();

  const sections = [
    {
      title: 'ארץ התנ"ך — חידון התנ"ך של גדוד אלון 4',
      description: 'תחרות הלמידה הגדולה של הגדוד. הפלוגות יתחרו זו בזו על ידע תנ"כי, דרך בחנים דיגיטליים וריצות ניווט מיוחדות.',
      icon: <BookOpen size={32} color="#C16200" />,
      bgColor: '#FFF4E5'
    },
    {
      title: 'צ\'יינג\' — שינוי גישה',
      description: 'מטרת המערכת היא להנגיש את הלמידה ולהפוך אותה לחווייתית ודיגיטלית. כל החומרים נמצאים בכף ידכם.',
      icon: <RefreshCw size={24} color="#2563EB" />,
      bgColor: '#EFF6FF'
    },
    {
      title: 'סף כניסה ופרסים',
      description: 'כל פלוגה צוברת ניקוד על בסיס ממוצע הציונים וכמות המשתתפים. הפלוגה המנצחת תזכה בפרס גדודי יוקרתי.',
      icon: <Trophy size={24} color="#059669" />,
      bgColor: '#F0FDF4'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <button 
        onClick={() => navigate('/')} 
        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '1.25rem' }}
      >
        <ArrowRight size={24} />
        הסבר כללי
      </button>

      {sections.map((section, index) => (
        <div key={index} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
             <h3 style={{ fontSize: '1.125rem', fontWeight: 700, maxWidth: '80%' }}>{section.title}</h3>
             <div className="icon-box" style={{ backgroundColor: section.bgColor, width: '40px', height: '40px' }}>
               {section.icon}
             </div>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', lineHeight: '1.6' }}>
            {section.description}
          </p>
        </div>
      ))}
    </div>
  );
};

export default Explanation;
