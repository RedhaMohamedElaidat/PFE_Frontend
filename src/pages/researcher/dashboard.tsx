// pages/Dashboard.tsx
import React, { useState, useEffect } from 'react';
import { Layout } from '../../components/layout/layout';
import { StatCard } from '../../components/common/statcard';
import { PublicationsChart } from '../../components/charts/publicationschart';
import { CitationsChart } from '../../components/charts/citationchart';
import { PublicationsTable } from '../../components/dashboard/publicationstable';
import { FileText, TrendingUp, Trophy, Users } from 'lucide-react';
import { getMyResearcher, getMyResearcherStats } from '../../services/api';

export const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [researcher, setResearcher] = useState<any>(null);
  const [stats, setStats] = useState({
    publications: 0,
    citations: 0,
    hIndex: 0,
    collaborators: 0
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les informations du chercheur
      const researcherResponse = await getMyResearcher();
      const researcherData = researcherResponse.data;
      setResearcher(researcherData);
      
      // Récupérer les statistiques du chercheur
      const statsResponse = await getMyResearcherStats();
      const statsData = statsResponse.data;
      
      setStats({
        publications: statsData.pub_count || 0,
        citations: statsData.total_citations || 0,
        hIndex: statsData.h_index || 0,
        collaborators: statsData.collaborators_count || 0
      });
      
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      setError(err.response?.data?.error || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getFullName = () => {
    if (researcher?.user) {
      return `Dr. ${researcher.user.first_name} ${researcher.user.last_name}`;
    }
    return 'Researcher';
  };

  if (loading) {
    return (
      <Layout title="Dashboard" subtitle="Loading your research data...">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Dashboard" subtitle="Welcome to BiblioPro">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={fetchDashboardData}
            className="mt-3 px-4 py-2 text-blue-600 hover:text-blue-800 font-medium border border-blue-600 rounded hover:bg-blue-50 transition-colors text-sm"
          >
            Try Again
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout 
      title="Dashboard" 
      subtitle={`${getGreeting()}, ${getFullName()}`}
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={FileText}
          label="Publications"
          value={stats.publications}
          trend={stats.publications > 0 ? 12 : 0}
          iconColor="bg-blue-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Citations"
          value={stats.citations.toLocaleString()}
          trend={stats.citations > 0 ? 8 : 0}
          iconColor="bg-green-600"
        />
        <StatCard
          icon={Trophy}
          label="H-Index"
          value={stats.hIndex}
          trend={stats.hIndex > 0 ? 5 : 0}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={Users}
          label="Collaborators"
          value={stats.collaborators}
          trend={stats.collaborators > 0 ? -3 : 0}
          iconColor="bg-orange-600"
        />
      </div>

      {/* Charts Section - Publications & Citations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PublicationsChart />
        <CitationsChart />
      </div>

      {/* Publications Section - Only 5 Publications */}
      <div className="mt-6">
        <PublicationsTable limit={5} />
      </div>
    </Layout>
  );
};

export default Dashboard;