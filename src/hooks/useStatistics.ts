import { useState, useEffect } from 'react';
import { collection, query, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import type { Company, LeaderboardEntry } from '../types';

interface CompanyStats extends Company {
  submitsCount: number;
}

interface StatisticsData {
  companies: CompanyStats[];
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
}

export const useStatistics = (): StatisticsData => {
  const [companies, setCompanies] = useState<CompanyStats[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Fetch all battalions
        const battalionsSnap = await getDocs(collection(db, 'battalions'));
        const battalionsMap: Record<string, string> = {};
        battalionsSnap.forEach(doc => {
          const data = doc.data();
          if (!data.isDeleted) {
            battalionsMap[doc.id] = data.name;
          }
        });

        // 2. Fetch all companies
        const companiesSnap = await getDocs(collection(db, 'companies'));
        const companiesMap: Record<string, string> = {}; // id -> name
        const companyStatsMap: Record<string, CompanyStats> = {};

        companiesSnap.forEach(doc => {
          const data = doc.data();
          if (!data.isDeleted && data.battalionId && battalionsMap[data.battalionId]) {
            const fullName = `גדוד ${battalionsMap[data.battalionId]} פלוגה ${data.name}`;
            companiesMap[doc.id] = fullName;
            companyStatsMap[doc.id] = {
              id: doc.id,
              battalionId: data.battalionId,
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

        // 2. Fetch all users to get companyId mapping
        const usersSnap = await getDocs(collection(db, 'users'));
        const userCompanyMap: Record<string, string> = {}; // userId -> companyId
        usersSnap.forEach(doc => {
          const data = doc.data();
          if (data.companyId) {
            userCompanyMap[doc.id] = data.companyId;
          }
        });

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
        }> = {};

        // Aggregate company stats
        const companyScoreSums: Record<string, number> = {};
        const companySubmitCounts: Record<string, number> = {};
        const companySuccess: Record<string, number> = {};

        submissionsSnap.forEach(doc => {
          const data = doc.data();
          const userId: string = data.userId;
          const companyId: string | undefined = userCompanyMap[userId];
          const score: number = data.score || 0;
          const timeTaken: number = data.timeTaken || 0;
          const userName: string = data.userName || data.userEmail || 'אנונימי';

          // Aggregate company data
          if (companyId && companyStatsMap[companyId]) {
            companyScoreSums[companyId] = (companyScoreSums[companyId] || 0) + score;
            companySubmitCounts[companyId] = (companySubmitCounts[companyId] || 0) + 1;
            if (score >= 60) {
              companySuccess[companyId] = (companySuccess[companyId] || 0) + 1;
            }
          }

          // Track best submission per user for leaderboard
          if (!bestPerUser[userId] || score > bestPerUser[userId].score) {
            bestPerUser[userId] = {
              id: userId,
              name: userName,
              score,
              timeTaken,
              companyId: companyId || '',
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
            companyName: companiesMap[u.companyId] || '',
          }));

        setCompanies(finalCompanies);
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

  return { companies, leaderboard, loading, error };
};

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
