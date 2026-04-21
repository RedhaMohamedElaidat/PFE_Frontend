// pages/laboratory/LabDashboard.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LabLayout } from '../../components/layout/lablayout';
import { StatCard } from '../../components/common/statcard';
import { TeamDetailsModal } from '../../components/modals/TeamDetailsModal';
import { 
  FileText, 
  TrendingUp, 
  Trophy, 
  Users, 
  Loader, 
  AlertCircle,
  Building2,
  Globe,
  BookOpen,
  Award
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import * as API from '../../services/api';
 
interface LabStats {
  name: string;
  team_count: number;
  researcher_count: number;
  avg_h_index: number;
  max_h_index: number;
  total_publications: number;
  total_citations: number;
  productivity_score: number;
}
 
interface Researcher {
  user_id?: number;
  user?: {
    user_id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  username?: string;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  email?: string;
  h_index: number;
  research_field?: string;
  publication_count?: number;
  orcid?: string;
}
 
interface LabInfo {
  ID: number;
  name: string;
  description: string;
  website: string;
  institution_name?: string;
  current_manager_name?: string;
}
 
interface Team {
  ID: number;
  name: string;
  description?: string;
  member_count?: number;
}
 
interface PublicationByYear {
  year: number;
  publications: number;
}
 
interface CollaborationData {
  lab_id: number;
  lab_name: string;
  total_collaborators: number;
  internal_collabs: number;
  external_collabs: number;
  countries: number;
  total_publications : number;
  sum_member_publications : number;
  internal_collaborators: any[];
  external_collaborators: any[];
  top_collaborators: any[];
  geographic_distribution: Array<{ name: string; value: number }>;
  timeline: Array<{ year: number; internal: number; external: number }>;
}
 
const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];
 
export const LabDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { labId } = useParams<{ labId: string }>();
  const [labInfo, setLabInfo] = useState<LabInfo | null>(null);
  const [stats, setStats] = useState<LabStats | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [topResearchers, setTopResearchers] = useState<Researcher[]>([]);
  const [publicationsByYear, setPublicationsByYear] = useState<PublicationByYear[]>([]);
  const [collaborations, setCollaborations] = useState<CollaborationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [selectedTeam, setSelectedTeam] = useState<{ id: number; name: string } | null>(null);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
 
  useEffect(() => {
    // Vérifier l'authentification
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/lab-leader/login');
      return;
    }
 
    const user = JSON.parse(userStr);
    if (!user.is_lab_manager) {
      navigate('/lab-leader/login');
      return;
    }
 
    if (!labId) {
      navigate('/lab-leader/login');
      return;
    }
 
    fetchLabData(parseInt(labId));
  }, [labId, navigate]);
 
  const fetchLabData = async (id: number) => {
    setLoading(true);
    setError(null);
    
    try {
      // Utiliser l'endpoint dashboard pour tout récupérer en un seul appel
      const dashboardResponse = await API.getLaboratoryDashboard(id);
      const dashboardData = dashboardResponse.data;
      setLabInfo(dashboardData.laboratory);
      setStats(dashboardData.stats);
      setTeams(dashboardData.teams || []);
      setTopResearchers(dashboardData.top_researchers || []);
      setPublicationsByYear(dashboardData.publications_by_year || []);
      setCollaborations(dashboardData.collaborations || null);
      
    } catch (err: any) {
      console.error('Error fetching lab data:', err);
      
      // Fallback: Récupérer les données séparément
      try {
        const [labResponse, statsResponse, teamsResponse, topResearchersResponse, pubsByYearResponse, collabResponse] = await Promise.all([
          API.getLaboratory(id),
          API.getLaboratoryStats(id),
          API.getLaboratoryTeams(id),
          API.getLaboratoryTopResearchers(id, 5),
          API.getLaboratoryPublicationsByYear(id),
          API.getLaboratoryCollaborations(id).catch(() => ({ data: null }))
        ]);
        
        setLabInfo(labResponse.data);
        setStats(statsResponse.data);
        setTeams(teamsResponse.data);
        setTopResearchers(topResearchersResponse.data);
        setPublicationsByYear(pubsByYearResponse.data);
        setCollaborations(collabResponse.data);
        
      } catch (fallbackErr) {
        console.error('Fallback error:', fallbackErr);
        setError('Impossible de charger les données du laboratoire');
      }
    } finally {
      setLoading(false);
    }
  };

  // Ouvrir la modal
  const handleViewTeam = (teamId: number, teamName: string) => {
    setSelectedTeam({ id: teamId, name: teamName });
    setIsTeamModalOpen(true);
  };

  // Fermer la modal
  const handleCloseModal = () => {
    setIsTeamModalOpen(false);
    setSelectedTeam(null);
  };
 
  const collaborationData = collaborations ? [
    { name: 'Internal', value: collaborations.internal_collabs },
    { name: 'External', value: collaborations.external_collabs }
  ] : [];
 
  if (loading) {
    return (
      <LabLayout 
        title="Laboratory Dashboard" 
        subtitle={`Loading data...`}
        labId={labId}
      >
        <div className="flex items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      </LabLayout>
    );
  }
 
  if (error) {
    return (
      <LabLayout 
        title="Laboratory Dashboard" 
        subtitle="Error"
        labId={labId}
      >
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <div className="text-red-700">{error}</div>
        </div>
      </LabLayout>
    );
  }
 
  return (
    
      <div className="space-y-8">

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={FileText}
          label="Total Publications"
          value={collaborations?.sum_member_publications || 0}
          trend={18}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Citations"
          value={(stats?.total_citations || 0).toLocaleString()}
          trend={14}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={Trophy}
          label="Average H-Index"
          value={stats?.avg_h_index || 0}
          trend={4}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={Building2}
          label="Research Teams"
          value={stats?.team_count || 0}
          iconColor="bg-primary-600"
        />
      </div>
 
      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Publications Over Time */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Publications Over Time
          </h3>
          {publicationsByYear.length === 0 || publicationsByYear.every(d => d.publications === 0) ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <FileText className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-sm">No publication data available</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={publicationsByYear}>
                <defs>
                  <linearGradient id="colorPubs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="year" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} allowDecimals={false} />
                <Tooltip 
                  formatter={(value: any) => [`${value} publications`, 'Publications']}
                  labelFormatter={(label) => `Year: ${label}`}
                />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="publications" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorPubs)"
                  name="Publications"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
 
        {/* Collaboration Distribution */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Collaboration Network
          </h3>
          {collaborationData.length === 0 || (collaborationData[0].value === 0 && collaborationData[1].value === 0) ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <Globe className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-sm">No collaboration data available</p>
              <p className="text-xs text-gray-400 mt-1">
                {collaborations?.total_collaborators === 0 ? 'No collaborators found' : 'Data will appear when team members publish'}
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={collaborationData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {collaborationData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`${value} collaborations`, 'Count']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
          
          {/* Collaboration Stats */}
          {collaborations && collaborations.total_collaborators > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-500">Total</p>
                <p className="font-semibold text-gray-900">{collaborations.total_collaborators}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-500">Countries</p>
                <p className="font-semibold text-gray-900">{collaborations.countries}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-500">External</p>
                <p className="font-semibold text-primary-600">{collaborations.external_collabs}</p>
              </div>
            </div>
          )}
        </div>
      </div>
 
      {/* Teams Section */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Research Teams ({teams.length})</h3>
          <button 
            onClick={() => navigate(`/lab-leader/create-team/${labId}`)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            Create Team
          </button>
        </div>
        
        {teams.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No teams yet</p>
            <button 
              onClick={() => navigate(`/lab-leader/create-team/${labId}`)}
              className="mt-3 text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              Create your first team →
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Members</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {teams.map((team) => (
                  <tr key={team.ID} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center mr-3">
                          <Users className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-sm font-medium text-gray-900">{team.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {team.description?.substring(0, 50) || 'No description'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{team.member_count || 0}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleViewTeam(team.ID, team.name)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
 
      {/* Top Researchers */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Top Researchers by H-Index</h3>
        </div>
        {topResearchers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Award className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No researchers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Researcher</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Research Field</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">H-Index</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {topResearchers.map((researcher, index) => {
                  // Extraire le nom correctement
                  let fullName = '';
                  let username = '';
                  
                  if (researcher.user) {
                    fullName = `${researcher.user.first_name || ''} ${researcher.user.last_name || ''}`.trim();
                    username = researcher.user.username || '';
                  } else {
                    fullName = researcher.full_name || researcher.name || 
                              `${researcher.first_name || ''} ${researcher.last_name || ''}`.trim();
                    username = researcher.username || '';
                  }
                  
                  if (!username && researcher.user?.username) {
                    username = researcher.user.username;
                  }
                  if (!username && researcher.user_id) {
                    username = `user_${researcher.user_id}`;
                  }
                  
                  if (!fullName) {
                    fullName = username || `Researcher ${researcher.user_id || index + 1}`;
                  }
                  
                  const displayUsername = username || 'no username';
                  
                  const gradients = [
                    'from-primary-500 to-primary-700',
                    'from-blue-500 to-indigo-600',
                    'from-purple-500 to-violet-600',
                    'from-orange-500 to-amber-600',
                    'from-pink-500 to-rose-600',
                  ];
                  const gradient = gradients[index % gradients.length];
                  const initials = fullName.split(' ').map(n => n[0] || '').join('').toUpperCase().slice(0, 2);
                  
                  return (
                    <tr key={researcher.user_id || index} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${gradient} text-white flex items-center justify-center font-semibold text-sm mr-3 shadow-sm`}>
                            {initials || '?'}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{fullName}</div>
                            {displayUsername !== 'no username' && (
                              <div className="text-xs text-gray-500">@{displayUsername}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                          {researcher.research_field || 'Not specified'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-gray-900">
                          {researcher.publication_count || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                          <Trophy className="w-3 h-3 mr-1" />
                          {researcher.h_index || 0}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

 
      {/* Bottom Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Laboratory Info */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary-600" />
            Laboratory Information
          </h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-500">Laboratory Name</p>
              <p className="text-sm font-medium text-gray-900">{labInfo?.name}</p>
            </div>
            {labInfo?.institution_name && (
              <div>
                <p className="text-xs text-gray-500">Institution</p>
                <p className="text-sm font-medium text-gray-900">{labInfo.institution_name}</p>
              </div>
            )}
            {labInfo?.current_manager_name && (
              <div>
                <p className="text-xs text-gray-500">Current Manager</p>
                <p className="text-sm font-medium text-gray-900">{labInfo.current_manager_name}</p>
              </div>
            )}
            {labInfo?.description && (
              <div>
                <p className="text-xs text-gray-500">Description</p>
                <p className="text-sm text-gray-600">{labInfo.description}</p>
              </div>
            )}
            {labInfo?.website && (
              <div>
                <p className="text-xs text-gray-500">Website</p>
                <a href={labInfo.website} target="_blank" rel="noopener noreferrer" 
                   className="text-sm text-primary-600 hover:text-primary-700">
                  {labInfo.website}
                </a>
              </div>
            )}
          </div>
        </div>
 
        {/* Key Metrics */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Key Metrics
          </h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-900">Publications per Researcher</p>
              <span className="text-sm font-medium text-primary-600">
                {stats?.researcher_count && stats?.researcher_count > 0 && stats.total_publications 
                  ? (stats.total_publications / stats.researcher_count).toFixed(1) 
                  : stats?.total_publications && stats?.total_publications > 0 && stats.researcher_count === 0
                    ? stats.total_publications.toFixed(1)
                    : '0'}
              </span>
            </div>
            
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-900">Citations per Publication</p>
              <span className="text-sm font-medium text-primary-600">
                {stats?.total_publications && stats.total_publications > 0 && stats.total_citations
                  ? (stats.total_citations / stats.total_publications).toFixed(1)
                  : '0'}
              </span>
            </div>
            
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-900">Max H-Index</p>
              <span className="text-sm font-medium text-primary-600">
                {stats?.max_h_index || 0}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-900">Productivity Score</p>
              <span className="text-sm font-medium text-primary-600">
                {stats?.productivity_score || 0}
              </span>
            </div>
            
            {collaborations && (
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <p className="text-sm font-medium text-gray-900">Total Collaborators</p>
                <span className="text-sm font-medium text-primary-600">
                  {collaborations.total_collaborators || 0}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
      

      {/* Team Details Modal */}
      {selectedTeam && (
        <TeamDetailsModal
          teamId={selectedTeam.id}
          teamName={selectedTeam.name}
          isOpen={isTeamModalOpen}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
};