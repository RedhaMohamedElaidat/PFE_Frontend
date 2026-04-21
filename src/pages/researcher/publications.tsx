// pages/Publications.tsx
import React, { useState, useEffect } from 'react';
import { Layout } from '../../components/layout/layout';
import { StatCard } from '../../components/common/statcard';
import { PublicationsTable } from '../../components/publications/publicationstable';
import { PublicationTimeline } from '../../components/publications/publicationtimeline';
import TopVenues from '../../components/publications/topvenues';
import { FileText, Calendar, Star, TrendingUp } from 'lucide-react';
import { getMyResearcherStats, getMyPublications } from '../../services/api';

export const Publications: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    thisYear: 0,
    mostCited: 0,
    totalCitations: 0,
  });

  useEffect(() => {
    fetchPublicationsData();
  }, []);

  const fetchPublicationsData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les statistiques
      const statsResponse = await getMyResearcherStats();
      const statsData = statsResponse.data;
      
      // Récupérer les publications pour calculer "this year"
      const pubsResponse = await getMyPublications();
      const publications = pubsResponse.data;
      
      const currentYear = new Date().getFullYear();
      const thisYearCount = publications.filter(
        (pub: any) => pub.publication_year === currentYear
      ).length;
      
      // Trouver l'article le plus cité
      const mostCited = publications.reduce(
        (max: number, pub: any) => Math.max(max, pub.citation_count || 0),
        0
      );
      
      setStats({
        total: statsData.pub_count || 0,
        thisYear: thisYearCount,
        mostCited: mostCited,
        totalCitations: statsData.total_citations || 0,
      });
      
    } catch (err: any) {
      console.error('Error fetching publications data:', err);
      setError(err.response?.data?.error || 'Failed to load publications data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout title="My Publications" subtitle="Loading your publications...">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="My Publications" subtitle="Manage and track all your publications">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={fetchPublicationsData}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm"
          >
            Try Again
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title="My Publications"
      subtitle={`Manage and track all your publications (${stats.total} total)`}
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={FileText}
          label="Total Publications"
          value={stats.total}
          iconColor="bg-blue-600"
        />
        <StatCard
          icon={Calendar}
          label="This Year"
          value={stats.thisYear}
          trend={stats.thisYear > 0 ? 12 : 0}
          iconColor="bg-green-600"
        />
        <StatCard
          icon={Star}
          label="Most Cited"
          value={stats.mostCited}
          iconColor="bg-yellow-500"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Citations"
          value={stats.totalCitations.toLocaleString()}
          trend={stats.totalCitations > 0 ? 8 : 0}
          iconColor="bg-purple-600"
        />
      </div>

      {/* Publications Table */}
      <PublicationsTable />

      {/* Bottom Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PublicationTimeline />
        <TopVenues />
      </div>
    </Layout>
  );
};