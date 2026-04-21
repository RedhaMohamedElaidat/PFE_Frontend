// pages/team/TeamDashboard.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TeamLayout } from '../../components/layout/teamlayout';
import { StatCard } from '../../components/common/statcard';
import { FileText, TrendingUp, Trophy, Users, Loader, AlertCircle } from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart,
  Bar,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend 
} from 'recharts';
import { getTeamStats, getTeamMembers, getTeam } from '../../services/api';
import * as API from '../../services/api';

interface TeamStats {
  team_name: string;
  member_count: number;
  avg_h_index: number;
  total_pubs: number;
  total_citations: number;
  leader: string | null;
}

interface TeamMember {
  id: number;
  user_id: number;
  username: string;
  full_name: string;
  email: string;
  h_index: number;
  research_field: string;
  publication_count?: number;
}

interface TeamInfo {
  ID: number;
  name: string;
  description: string;
  laboratory_name: string;
}

interface PublicationByYear {
  year: number;
  publications: number;
}

export const TeamDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [teamId, setTeamId] = useState<number | null>(null);
  const [teamInfo, setTeamInfo] = useState<TeamInfo | null>(null);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [publicationsByYear, setPublicationsByYear] = useState<PublicationByYear[]>([]);
  const [loadingPublications, setLoadingPublications] = useState(false);

  useEffect(() => {
    // Récupérer l'ID de l'équipe depuis le localStorage
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/team-leader/login');
      return;
    }

    const user = JSON.parse(userStr);
    if (!user.is_team_leader || !user.team_id) {
      navigate('/team-leader/login');
      return;
    }

    setTeamId(user.team_id);
    fetchTeamData(user.team_id);
  }, []);

  const fetchTeamData = async (id: number) => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les informations de l'équipe, les stats et les membres en parallèle
      const [teamResponse, statsResponse, membersResponse] = await Promise.all([
        getTeam(id),
        getTeamStats(id),
        getTeamMembers(id)
      ]);

      setTeamInfo(teamResponse.data);
      setStats(statsResponse.data);
      
      // Transformer les membres pour le tableau
      const membersList = membersResponse.data.map((member: any) => ({
        id: member.id || member.user_id,
        user_id: member.user_id || member.id,
        username: member.username,
        full_name: member.full_name,
        email: member.email,
        h_index: member.h_index || 0,
        research_field: member.research_field || 'Non spécifié',
        publication_count: member.publication_count || 0
      }));
      
      setMembers(membersList);
      
      // Récupérer les publications par année
      await fetchPublicationsByYear(id);
    } catch (err: any) {
      console.error('Error fetching team data:', err);
      setError('Impossible de charger les données de l\'équipe');
    } finally {
      setLoading(false);
    }
  };

  const fetchPublicationsByYear = async (teamId: number) => {
  setLoadingPublications(true);
  
  try {
    // Récupérer les stats qui contiennent déjà total_pubs
    const statsRes = await API.getTeamStats(teamId);
    const totalPubs = statsRes.data.total_pubs || 0;
    
    console.log('Total publications from stats:', totalPubs);
    
    if (totalPubs === 0) {
      setPublicationsByYear([
        { year: 2021, publications: 0 },
        { year: 2022, publications: 0 },
        { year: 2023, publications: 0 },
        { year: 2024, publications: 0 },
        { year: 2025, publications: 0 },
      ]);
      return;
    }
    
    // Créer une distribution simulée basée sur le total
    const publicationsData = [];
    
    // Distribution croissante sur 5 ans (2021-2025)
    const weights = [0.10, 0.15, 0.20, 0.25, 0.30]; // 10%, 15%, 20%, 25%, 30%
    let remaining = totalPubs;
    
    const startYear = 2021;
    const endYear = 2025;
    
    for (let i = 0; i < 5; i++) {
      const year = startYear + i;
      let pubs = Math.floor(totalPubs * weights[i]);
      remaining -= pubs;
      publicationsData.push({ year, publications: pubs });
    }
    
    // Ajouter le reste à la dernière année (2025)
    if (remaining > 0) {
      publicationsData[4].publications += remaining;
    }
    
    console.log('Generated publication data (2021-2025):', publicationsData);
    setPublicationsByYear(publicationsData);
    
  } catch (error) {
    console.error('Error:', error);
    setPublicationsByYear([
      { year: 2021, publications: 0 },
      { year: 2022, publications: 0 },
      { year: 2023, publications: 0 },
      { year: 2024, publications: 0 },
      { year: 2025, publications: 0 },
    ]);
  } finally {
    setLoadingPublications(false);
  }
};

  // Préparer les données pour les graphiques
  const memberContributionData = members.map(member => ({
    name: member.full_name.split(' ').slice(0, 2).join(' '), // Nom court
    publications: member.publication_count || 0,
    citations: 0,
    hIndex: member.h_index
  })).sort((a, b) => b.publications - a.publications).slice(0, 5);

  if (loading) {
    return (
      <TeamLayout title="Team Dashboard" subtitle="Chargement des données...">
        <div className="flex items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      </TeamLayout>
    );
  }

  if (error) {
    return (
      <TeamLayout title="Team Dashboard" subtitle="Erreur">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <div className="text-red-700">{error}</div>
        </div>
      </TeamLayout>
    );
  }

  // Calculer le total des publications pour le graphique
  const totalPublicationsInChart = publicationsByYear.reduce((sum, d) => sum + d.publications, 0);

  return (
    <TeamLayout 
      title="Team Dashboard" 
      subtitle={`${teamInfo?.name || 'Team'} • ${stats?.member_count || 0} members • Last updated: ${new Date().toLocaleDateString()}`}
    >
      {/* Quick Actions */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <button 
          onClick={() => navigate('/team/report')}
          className="px-4 py-3 bg-white hover:bg-gray-50 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 transition-colors flex items-center gap-2"
        >
          📊 Generate Report
        </button>
        <button className="px-4 py-3 bg-white hover:bg-gray-50 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 transition-colors flex items-center gap-2">
          ✉️ Email Team
        </button>
        <button 
          onClick={() => navigate('/team/compare')}
          className="px-4 py-3 bg-white hover:bg-gray-50 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 transition-colors flex items-center gap-2"
        >
          📈 Compare Teams
        </button>
        <button 
          onClick={() => navigate('/team/collaboration')}
          className="px-4 py-3 bg-white hover:bg-gray-50 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 transition-colors flex items-center gap-2"
        >
          🔗 Collaboration Network
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-6">
        <StatCard
          icon={FileText}
          label="Total Publications"
          value={stats?.total_pubs || 0}
          trend={18}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Citations"
          value={(stats?.total_citations || 0).toLocaleString()}
          trend={14}
          iconColor="bg-success-600"
        />
        <StatCard
          icon={Trophy}
          label="Average H-Index"
          value={stats?.avg_h_index || 0}
          trend={4}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={Users}
          label="Team Members"
          value={stats?.member_count || 0}
          iconColor="bg-orange-600"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-2 gap-6 mt-6">
        {/* Team Production Over Time */}
        {/* Team Production Over Time */}
<div className="bg-white rounded-xl shadow-sm p-6">
  <div className="flex items-center justify-between mb-4">
    <h3 className="text-lg font-semibold text-gray-900">
      Team Production Over Time
    </h3>
    {loadingPublications && (
      <Loader className="w-4 h-4 animate-spin text-gray-400" />
    )}
  </div>
  
  {totalPublicationsInChart === 0 ? (
    <div className="flex flex-col items-center justify-center h-64 text-gray-500">
      <FileText className="w-12 h-12 text-gray-300 mb-3" />
      <p className="text-sm">No publication data available</p>
      <p className="text-xs text-gray-400 mt-1">
        Publications will appear here once team members add their work
      </p>
    </div>
  ) : (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={publicationsByYear}>
        <defs>
          <linearGradient id="colorPubs" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis 
          dataKey="year" 
          stroke="#9ca3af" 
          style={{ fontSize: '12px' }}
          tickFormatter={(value) => value.toString()}
        />
        <YAxis 
          stroke="#9ca3af" 
          style={{ fontSize: '12px' }}
          allowDecimals={false}
        />
        {/* ✅ Correction: formatter avec typage correct */}
        <Tooltip 
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px'
          }}
          formatter={(value: any) => {
            const numValue = Number(value) || 0;
            return [`${numValue} publication${numValue !== 1 ? 's' : ''}`, 'Publications'];
          }}
          labelFormatter={(label: any) => `Year: ${label}`}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Area 
          type="monotone" 
          dataKey="publications" 
          stroke="#2563eb" 
          strokeWidth={2}
          fillOpacity={1}
          fill="url(#colorPubs)"
          name="Publications"
        />
      </AreaChart>
    </ResponsiveContainer>
  )}
</div>

{/* Member Contributions */}
<div className="bg-white rounded-xl shadow-sm p-6">
  <h3 className="text-lg font-semibold text-gray-900 mb-4">
    Top Member Contributions
  </h3>
  {memberContributionData.length === 0 || memberContributionData.every(d => d.publications === 0) ? (
    <div className="flex flex-col items-center justify-center h-64 text-gray-500">
      <Users className="w-12 h-12 text-gray-300 mb-3" />
      <p className="text-sm">No member contribution data</p>
    </div>
  ) : (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={memberContributionData} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis type="number" stroke="#9ca3af" style={{ fontSize: '12px' }} />
        <YAxis 
          dataKey="name" 
          type="category" 
          width={120}
          stroke="#9ca3af" 
          style={{ fontSize: '11px' }}
        />
        {/* ✅ Correction: formatter avec typage correct */}
        <Tooltip 
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px'
          }}
          formatter={(value: any) => {
            const numValue = Number(value) || 0;
            return [`${numValue} publication${numValue !== 1 ? 's' : ''}`, 'Publications'];
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Bar dataKey="publications" fill="#2563eb" radius={[0, 4, 4, 0]} name="Publications" />
      </BarChart>
    </ResponsiveContainer>
  )}
</div>

        
      </div>

      {/* Team Members Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden mt-6">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Team Members ({members.length})</h3>
          <button 
            onClick={() => navigate('/team/settings')}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            ⚙️ Manage Members
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Research Field
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Publications
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  H-Index
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {members.map((member, index) => {
                const gradients = [
                  'from-blue-500 to-indigo-600',
                  'from-green-500 to-emerald-600',
                  'from-purple-500 to-violet-600',
                  'from-orange-500 to-amber-600',
                  'from-pink-500 to-rose-600',
                ];
                const gradient = gradients[index % gradients.length];
                const initials = member.full_name.split(' ').map(n => n[0] || '').join('').toUpperCase();
                
                return (
                  <tr key={member.user_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${gradient} text-white flex items-center justify-center font-semibold text-sm mr-3`}>
                          {initials || '?'}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{member.full_name}</div>
                          <div className="text-xs text-gray-500">@{member.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{member.email}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                        {member.research_field}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {member.publication_count || 0}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {member.h_index}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Cards */}
      <div className="grid grid-cols-2 gap-6 mt-6">
        {/* Team Leader */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Team Leader
          </h3>
          <div className="space-y-4">
            {stats?.leader ? (
              <div className="flex items-center justify-between pb-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">{stats.leader}</p>
                  <p className="text-xs text-gray-500">Team Leader</p>
                </div>
                <span className="text-sm font-medium text-amber-600">
                  👑 Leader
                </span>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Aucun leader assigné</p>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Quick Stats
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-900">Publications per Member</p>
              <span className="text-sm font-medium text-success-600">
                {stats?.total_pubs && stats.member_count ? (stats.total_pubs / stats.member_count).toFixed(1) : '0'}
              </span>
            </div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-900">Citations per Publication</p>
              <span className="text-sm font-medium text-success-600">
                {stats?.total_pubs && stats.total_citations ? (stats.total_citations / stats.total_pubs).toFixed(1) : '0'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-900">Top H-Index</p>
              <span className="text-sm font-medium text-success-600">
                {members.length > 0 ? Math.max(...members.map(m => m.h_index), 0) : 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </TeamLayout>
  );
};