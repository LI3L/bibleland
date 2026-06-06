import React from 'react';
import { Calendar, Info, Map } from 'lucide-react';
import PageHeader from '../components/PageHeader';

const Explanation: React.FC = () => {
  return (
    <div className="page-container">
      <PageHeader title="הסבר כללי" />

      {/* Intro */}
      <div className="card" style={{ marginBottom: '16px', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1C1C1E', marginBottom: '12px' }}>
          בְּרוּכִים הַבָּאִים<br />לְחִידוֹן הַתַּנָּ״ךְ בַּהַ״ד 1!
        </h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '1rem', fontWeight: 600 }}>
          ביום י"ג תמוז תשפ"ו, 28.06.26 יתקיים חידון תנ"ך בה"ד 1 לכלל משרתי הבה"ד - צוערים, מטה, מילואים - בנוכחות מפקד הבה"ד וסגל בכיר.
        </p>
        <p style={{ color: 'var(--primary)', fontWeight: 800, marginTop: '16px', fontSize: '1.1rem' }}>
          כל אחד / אחת יכול להיות מתמודד בגמר – לגמרי תלוי בך!
        </p>
      </div>

      {/* How it works */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div className="icon-box" style={{ backgroundColor: '#EFF6FF', color: '#2563EB' }}>
            <Info size={24} />
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>איך זה עובד?</h3>
        </div>
        
        <ul style={{ 
          listStyleType: 'none', 
          padding: 0, 
          margin: 0, 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '12px',
          color: 'var(--text-secondary)',
          lineHeight: '1.6'
        }}>
          <li style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 900 }}>•</span>
            <span>לפניכם מיקודית ראשונה. עליכם ללמוד אותה בזמנכם החופשי (אם יש דבר כזה..).</span>
          </li>
          <li style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 900 }}>•</span>
            <span>לאחר שבוע וחצי יישלח לכם לינק לנייד האישי לבוחן הראשון. <strong>שימו לב!</strong> הבוחן הוא אך ורק על החומר שהיה במיקודית.</span>
          </li>
          <li style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 900 }}>•</span>
            <span>לאחר הבוחן השני ייבחר נציג מכל גדוד לחידון הפומבי. הנציגים שייבחרו יקבלו פרקי תנ"ך ללימוד עצמי לקראת החידון.</span>
          </li>
        </ul>
      </div>

      {/* Navigation run */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div className="icon-box" style={{ backgroundColor: '#EDE9FE', color: '#7C3AED' }}>
            <Map size={24} />
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>ריצת ניווט</h3>
        </div>

        <ul style={{ 
          listStyleType: 'none', 
          padding: 0, 
          margin: 0, 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '12px',
          color: 'var(--text-secondary)',
          lineHeight: '1.6'
        }}>
          <li style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: '#7C3AED', fontWeight: 900 }}>•</span>
            <span>ריצת ניווט היא אתגר שדה קבוצתי — תגיעו לנקודות, תפצחו סיסמאות ותענו על שאלות תנ״כיות בדרך.</span>
          </li>
          <li style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: '#7C3AED', fontWeight: 900 }}>•</span>
            <span>כל קבוצה רצה על מסלול צבעוני ייחודי. הניקוד מחושב לפי דיוק התשובות וזמן הריצה הכולל.</span>
          </li>
          <li style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: '#7C3AED', fontWeight: 900 }}>•</span>
            <span>בכניסה לניווט בחרו את האירוע הפעיל ואת מספר הקבוצה שלכם — ואתם בשטח!</span>
          </li>
        </ul>
      </div>

      {/* Gantt */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div className="icon-box" style={{ backgroundColor: '#FFF4E5', color: '#C16200' }}>
            <Calendar size={24} />
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>להלן הגאַנט, תרָשמו ביומנים!</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderRight: '3px solid #E5E5EA', paddingRight: '12px' }}>
            <span style={{ fontWeight: 800, color: '#1C1C1E' }}>ט"ז סיוון, 1.6</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>הפצת מיקודית ראשונה</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderRight: '3px solid #E5E5EA', paddingRight: '12px' }}>
            <span style={{ fontWeight: 800, color: '#1C1C1E' }}>כ"ד-כ"ח סיוון, 9-13.6</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>קבלת לינק לבוחן המקוון הראשון</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderRight: '3px solid #E5E5EA', paddingRight: '12px' }}>
            <span style={{ fontWeight: 800, color: '#1C1C1E' }}>כ"ט סיוון, 14.6</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>הפצת מיקודית שניה</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderRight: '3px solid #E5E5EA', paddingRight: '12px' }}>
            <span style={{ fontWeight: 800, color: '#1C1C1E' }}>ב'-ו' תמוז, 17-21.6</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>קבלת לינק לבוחן המקוון השני</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderRight: '3px solid #E5E5EA', paddingRight: '12px' }}>
            <span style={{ fontWeight: 800, color: '#1C1C1E' }}>ז’ תמוז, 22.6</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>הכרזה על המתמודדים שעלו לגמר</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderRight: '3px solid #E5E5EA', paddingRight: '12px' }}>
            <span style={{ fontWeight: 800, color: '#1C1C1E' }}>י' תמוז, 25.6</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>יום היערכות למתמודדי הגמר</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', borderRight: '3px solid #C16200', paddingRight: '16px', backgroundColor: '#FFF4E5', padding: '16px', borderRadius: '16px', marginTop: '4px' }}>
            <span style={{ fontWeight: 900, color: '#C16200', fontSize: '1.1rem' }}>י"ג תמוז, 28.6</span>
            <span style={{ color: '#92400E', fontSize: '1.1rem', fontWeight: 800 }}>גמר חידון התנ"ך!</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Explanation;
