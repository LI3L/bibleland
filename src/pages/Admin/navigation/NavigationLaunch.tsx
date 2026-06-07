import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase';
import { collection, query, getDocs, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import type { Company, Battalion, NavigationEvent, NavigationRoute } from '../../../types';

interface Props {
  eventId: string;
}

const NavigationLaunch: React.FC<Props> = ({ eventId }) => {
  const [battalions, setBattalions] = useState<Battalion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [eventData, setEventData] = useState<NavigationEvent | null>(null);
  
  const [groupNumber, setGroupNumber] = useState('');
  const [repName, setRepName] = useState('');
  const [battalionId, setBattalionId] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [routeId, setRouteId] = useState('');
  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);

  useEffect(() => {
    const fetchCompaniesAndEvent = async () => {
      try {
        const bq = query(collection(db, 'battalions'));
        const bSnap = await getDocs(bq);
        const bats = bSnap.docs.map(d => ({ id: d.id, ...d.data() } as Battalion)).filter(b => !b.isDeleted);
        setBattalions(bats);

        const q = query(collection(db, 'companies'));
        const snapshot = await getDocs(q);
        const comps = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Company)).filter(c => !c.isDeleted);
        setCompanies(comps);

        const eventDoc = await getDoc(doc(db, 'navigationEvents', eventId));
        let loadedRoutes: NavigationRoute[] = [];
        if (eventDoc.exists()) {
          const eData = { id: eventDoc.id, ...eventDoc.data() } as NavigationEvent;
          setEventData(eData);
          loadedRoutes = eData.routes || [];
        }

        // Load saved selections from localStorage
        const savedBatId = localStorage.getItem('launch_selected_battalion_id');
        const savedCompId = localStorage.getItem('launch_selected_company_id');
        const savedRouteId = localStorage.getItem('launch_selected_route_id');

        if (savedBatId && bats.some(b => b.id === savedBatId)) {
          setBattalionId(savedBatId);
        } else if (bats.length > 0) {
          setBattalionId(bats[0].id);
        }

        if (savedCompId && comps.some(c => c.id === savedCompId)) {
          setCompanyId(savedCompId);
        }

        if (savedRouteId && loadedRoutes.some(r => r.id === savedRouteId)) {
          setRouteId(savedRouteId);
        } else if (loadedRoutes.length > 0) {
          setRouteId(loadedRoutes[0].id);
        }
        setDataLoaded(true);
      } catch (error) {
        console.error(error);
        setDataLoaded(true);
      }
    };
    fetchCompaniesAndEvent();
  }, [eventId]);

  const filteredCompanies = companies.filter(c => c.battalionId === battalionId);

  // Sync selection change to localStorage
  const handleBattalionChange = (id: string) => {
    setBattalionId(id);
    localStorage.setItem('launch_selected_battalion_id', id);
  };

  const handleCompanyChange = (id: string) => {
    setCompanyId(id);
    localStorage.setItem('launch_selected_company_id', id);
  };

  const handleRouteChange = (id: string) => {
    setRouteId(id);
    localStorage.setItem('launch_selected_route_id', id);
  };

  // Auto-select first company when battalion changes if current selection is invalid
  useEffect(() => {
    if (!dataLoaded) return;
    if (filteredCompanies.length > 0) {
      const isCurrentValid = filteredCompanies.some(c => c.id === companyId);
      if (!isCurrentValid) {
        const defaultCompId = filteredCompanies[0].id;
        setCompanyId(defaultCompId);
        localStorage.setItem('launch_selected_company_id', defaultCompId);
      }
    } else {
      setCompanyId('');
      localStorage.removeItem('launch_selected_company_id');
    }
  }, [dataLoaded, battalionId, filteredCompanies, companyId]);

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupNumber || !repName || !battalionId || !routeId) {
      alert('נא למלא לפחות מספר צוות, שם נציג, גדוד, ומסלול');
      return;
    }
    
    setLoading(true);
    try {
      const selectedBattalion = battalions.find(b => b.id === battalionId);
      const selectedCompany = filteredCompanies.find(c => c.id === companyId);
      
      const finalCompanyId = selectedCompany ? selectedCompany.id : selectedBattalion?.id || '';
      const finalCompanyName = selectedCompany ? selectedCompany.name : selectedBattalion?.name || 'לא ידוע';

      const selectedRoute = eventData?.routes?.find(r => r.id === routeId);
      
      if (!selectedRoute) throw new Error("מסלול לא נמצא");
      
      await addDoc(collection(db, 'navigationGroups'), {
        eventId,
        groupNumber: parseInt(groupNumber),
        representativeName: repName,
        battalionId: selectedBattalion?.id || '',
        companyId: finalCompanyId,
        companyName: finalCompanyName,
        routeId: selectedRoute.id,
        routeName: selectedRoute.colorLabel,
        routeColor: selectedRoute.color,
        status: 'running',
        startTime: serverTimestamp(),
        currentWaypointIndex: 0,
        answers: [],
        correctAnswers: 0,
        totalQuestions: 0, 
        scorePercent: 0
      });

      alert('קבוצה הוזנקה בהצלחה! הטיימר החל.');
      setGroupNumber('');
      setRepName('');
      
    } catch (error) {
      console.error(error);
      let errMsg = '';
      if (error instanceof Error) errMsg = error.message;
      alert(`שגיאה בהזנקת קבוצה: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  if (!eventData) return <div>טוען נתונים...</div>;
  if (!eventData.routes || eventData.routes.length === 0) {
    return <div style={{ padding: '20px' }}>אין מסלולים מוגדרים. אנא הגדר מסלולים תחילה במסך ההגדרות.</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2 style={{ marginBottom: '20px' }}>הזנקת קבוצות</h2>
      
      <div style={{ padding: '24px', backgroundColor: '#F9FAFB', borderRadius: '12px', maxWidth: '600px' }}>
        <form onSubmit={handleLaunch} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div>
            <label style={{ display: 'block', marginBottom: '8px' }}>מספר קבוצה</label>
            <input 
              type="number"
              value={groupNumber}
              onChange={e => setGroupNumber(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
              placeholder="לדוגמה: 1"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px' }}>שם נציג (איש הקשר באפליקציה)</label>
            <input 
              type="text"
              value={repName}
              onChange={e => setRepName(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
              placeholder="לדוגמה: ישראל ישראלי"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px' }}>גדוד</label>
            <select 
              value={battalionId}
              onChange={(e) => handleBattalionChange(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
            >
              {battalions.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {filteredCompanies.length > 0 && (
            <div>
              <label style={{ display: 'block', marginBottom: '8px' }}>פלוגה</label>
              <select 
                value={companyId}
                onChange={(e) => handleCompanyChange(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
              >
                {filteredCompanies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: '8px' }}>מסלול נבחר</label>
            <select 
              value={routeId}
              onChange={(e) => handleRouteChange(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
            >
              {eventData.routes.map(r => (
                <option key={r.id} value={r.id}>מסלול {r.colorLabel}</option>
              ))}
            </select>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{ 
              backgroundColor: '#7C3AED', 
              color: 'white', 
              padding: '12px', 
              borderRadius: '8px',
              border: 'none',
              fontWeight: 'bold',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: '10px'
            }}
          >
            {loading ? 'מזניק...' : 'הזנק (הפעל טיימר)'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NavigationLaunch;
