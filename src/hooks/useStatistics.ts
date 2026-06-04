import { useState, useEffect } from 'react';
import { collection, query, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import type { Company, LeaderboardEntry } from '../types';

interface CompanyStats extends Company {
  submitsCount: number;
}

export interface BattalionStats {
  id: string;
  name: string;
  averageScore: number;
  successRate: number;
  submitsCount: number;
  fillingsCount: number;
  rank: number;
}

interface StatisticsData {
  companies: CompanyStats[];
  battalions: BattalionStats[];
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
}

export const useStatistics = (): StatisticsData => {
  const [companies, setCompanies] = useState<CompanyStats[]>([]);
  const [battalions, setBattalions] = useState<BattalionStats[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Fetch all battalions
        const battalionsSnap = await getDocs(collection(db, 'battalions'));
        const battalionsMap: Record<string, string> = {};
        const battalionStatsMap: Record<string, BattalionStats> = {};
        
        battalionsSnap.forEach(doc => {
          const data = doc.data();
          if (!data.isDeleted) {
            battalionsMap[doc.id] = data.name;
            battalionStatsMap[doc.id] = {
              id: doc.id,
              name: `גדוד ${data.name}`,
              averageScore: 0,
              successRate: 0,
              submitsCount: 0,
              fillingsCount: 0,
              rank: 0,
            };
          }
        });

        // 2. Fetch all companies
        const companiesSnap = await getDocs(collection(db, 'companies'));
        const companiesMap: Record<string, string> = {}; // id -> name
        const companyStatsMap: Record<string, CompanyStats> = {};

        companiesSnap.forEach(doc => {
          const data = doc.data();
          if (!data.isDeleted) {
            const battalionName = data.battalionId && battalionsMap[data.battalionId]
              ? `גדוד ${battalionsMap[data.battalionId]}`
              : '';
            const fullName = battalionName ? `${battalionName} פלוגה ${data.name}` : `פלוגה ${data.name}`;
            companiesMap[doc.id] = fullName;
            companyStatsMap[doc.id] = {
              id: doc.id,
              battalionId: data.battalionId || '',
              name: fullName,
              averageScore: 0,
              completionRate: data.completionRate || 0,
              rank: data.rank || 0,
              fillingsCount: 0,
              successRate: 0,
              submitsCount: 0,
            };
          }
        });

        // Add virtual company for Mifkada
        const mifkadaId = 'virtual-mifkada';
        companiesMap[mifkadaId] = 'מפקדה';
        companyStatsMap[mifkadaId] = {
          id: mifkadaId,
          battalionId: '',
          name: 'מפקדה',
          averageScore: 0,
          completionRate: 0,
          rank: 0,
          fillingsCount: 0,
          successRate: 0,
          submitsCount: 0,
        };



        // 3. Fetch test submissions (ordered by score for leaderboard)
        const submissionsQ = query(
          collection(db, 'testSubmissions'),
          orderBy('score', 'desc'),
          limit(200) // grab enough to aggregate
        );
        const submissionsSnap = await getDocs(submissionsQ);

        // Track best score per user for the leaderboard (avoid duplicate users)
        const bestPerUser: Record<string, {
          id: string;
          name: string;
          score: number;
          timeTaken: number;
          companyId: string;
          companyName: string;
        }> = {};

        // Aggregate company stats
        const companyScoreSums: Record<string, number> = {};
        const companySubmitCounts: Record<string, number> = {};
        const companySuccess: Record<string, number> = {};

        // Aggregate battalion stats
        const battalionScoreSums: Record<string, number> = {};
        const battalionSubmitCounts: Record<string, number> = {};
        const battalionSuccess: Record<string, number> = {};

        submissionsSnap.forEach(doc => {
          const data = doc.data();
          const userId: string = data.userId;
          const companyId: string | undefined = data.companyId;
          const score: number = data.score || 0;
          const timeTaken: number = data.timeTaken || 0;
          const userName: string = data.userName || data.userEmail || 'אנונימי';

          // Determine effective company ID (handle Mifkada)
          let effectiveCompanyId = companyId;
          if (!effectiveCompanyId && data.companyName === 'מפקדה') {
            effectiveCompanyId = 'virtual-mifkada';
          }

          // Aggregate company data
          if (effectiveCompanyId && companyStatsMap[effectiveCompanyId]) {
            companyScoreSums[effectiveCompanyId] = (companyScoreSums[effectiveCompanyId] || 0) + score;
            companySubmitCounts[effectiveCompanyId] = (companySubmitCounts[effectiveCompanyId] || 0) + 1;
            if (score >= 60) {
              companySuccess[effectiveCompanyId] = (companySuccess[effectiveCompanyId] || 0) + 1;
            }
          }

          // Aggregate battalion data
          const bId = data.battalionId;
          if (bId && battalionStatsMap[bId]) {
            battalionScoreSums[bId] = (battalionScoreSums[bId] || 0) + score;
            battalionSubmitCounts[bId] = (battalionSubmitCounts[bId] || 0) + 1;
            if (score >= 60) {
              battalionSuccess[bId] = (battalionSuccess[bId] || 0) + 1;
            }
          }

          // Track best submission per user for leaderboard
          if (!bestPerUser[userId] || score > bestPerUser[userId].score) {
            bestPerUser[userId] = {
              id: userId,
              name: userName,
              score,
              timeTaken,
              companyId: effectiveCompanyId || '',
              companyName: data.companyName || '',
            };
          }
        });

        // Build final company stats
        const finalCompanies: CompanyStats[] = Object.values(companyStatsMap).map(c => {
          const count = companySubmitCounts[c.id] || 0;
          const scoreSum = companyScoreSums[c.id] || 0;
          const successCount = companySuccess[c.id] || 0;
          return {
            ...c,
            submitsCount: count,
            fillingsCount: count,
            averageScore: count > 0 ? Math.round(scoreSum / count) : 0,
            successRate: count > 0 ? Math.round((successCount / count) * 100) : 0,
          };
        }).sort((a, b) => b.averageScore - a.averageScore);

        // Build final battalion stats
        const finalBattalions: BattalionStats[] = Object.values(battalionStatsMap).map(b => {
          const count = battalionSubmitCounts[b.id] || 0;
          const scoreSum = battalionScoreSums[b.id] || 0;
          const successCount = battalionSuccess[b.id] || 0;
          return {
            ...b,
            submitsCount: count,
            fillingsCount: count,
            averageScore: count > 0 ? Math.round(scoreSum / count) : 0,
            successRate: count > 0 ? Math.round((successCount / count) * 100) : 0,
          };
        }).sort((a, b) => b.averageScore - a.averageScore);

        // Build leaderboard: top 10 users by best score
        const topUsers: LeaderboardEntry[] = Object.values(bestPerUser)
          .sort((a, b) => b.score - a.score || a.timeTaken - b.timeTaken)
          .slice(0, 10)
          .map(u => ({
            id: u.id,
            name: u.name,
            score: u.score,
            time: formatTime(u.timeTaken),
            companyId: u.companyId,
            companyName: companiesMap[u.companyId] || u.companyName || '',
          }));

        setCompanies(finalCompanies);
        setBattalions(finalBattalions);
        setLeaderboard(topUsers);
      } catch (err) {
        console.error('Error fetching statistics:', err);
        setError('שגיאה בטעינת הנתונים');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return { companies, battalions, leaderboard, loading, error };
};

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
