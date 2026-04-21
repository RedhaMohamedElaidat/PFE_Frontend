import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  FileText,
  Globe,
  TrendingUp,
  Award,
  BookOpen,
  BarChart3,
  Loader,
  AlertCircle,
  ChevronRight,
  Calendar,
  Link2,
  Star,
  ExternalLink
} from 'lucide-react';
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
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import API from '../../services/api';

interface InstitutionStats {
  total_laboratories: number;
  total_publications: number;
  total_citations: number;
  total_collaborations: number;
  average_h_index: number;
  total_researchers: number;
  publications_growth: number;
}

interface Laboratory {
  id: number;
  name: string;
  manager: string;
  publications: number;
  citations: number;
  researchers: number;
  teams: number;
  h_index_avg: number;
}

interface PublicationByYear {
  year: number;
  publications: number;
}

interface CitationByYear {
  year: number;
  citations: number;
}

interface TopResearcher {
  id: number;
  name: string;
  h_index: number;
  research_field: string;
  laboratory: string;
  publication_count: number;
}

interface RecentActivity {
  title: string;
  year: number;
  citations: number;
  laboratory: string;
}

interface InstitutionInfo {
  id: number;
  name: string;
  type: string;
  type_display: string;
  description: string;
  website: string;
  ville: string;
}

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

// ================= FONCTION POUR GÉNÉRER DES COULEURS UNIQUES =================
const getAvatarGradient = (name: string) => {
  // Fonction de hash simple pour générer un nombre unique basé sur le nom
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) - hash) + name.charCodeAt(i);
    hash = hash & hash; // Convertir en entier 32 bits
  }
  
  // Générer une teinte unique (0-360)
  const hue = Math.abs(hash % 360);
  
  // Saturation: entre 60% et 80% pour des couleurs vives mais agréables
  const sat = 60 + (Math.abs((hash >> 8) % 20));
  
  // Luminosité: entre 50% et 65%
  const light = 50 + (Math.abs((hash >> 16) % 15));
  
  // Deuxième couleur pour le dégradé (plus foncée)
  const light2 = Math.max(35, light - 15);
  
  // Angle du dégradé (0-360)
  const angle = Math.abs((hash >> 24) % 360);
  
  return {
    backgroundImage: `linear-gradient(${angle}deg, 
      hsl(${hue}, ${sat}%, ${light}%), 
      hsl(${hue}, ${sat}%, ${light2}%))`,
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  };
};

// Fonction pour extraire les initiales
const getInitials = (name: string) => {
  return name
    .split(' ')
    .map(n => n[0] || '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export const InstitutionDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [institutionInfo, setInstitutionInfo] = useState<InstitutionInfo | null>(null);
  const [stats, setStats] = useState<InstitutionStats | null>(null);
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [publicationsByYear, setPublicationsByYear] = useState<PublicationByYear[]>([]);
  const [citationsByYear, setCitationsByYear] = useState<CitationByYear[]>([]);
  const [topResearchers, setTopResearchers] = useState<TopResearcher[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkInstitutionDirector();
  }, []);

  const checkInstitutionDirector = async () => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/institution/login');
      return;
    }

    try {
      const response = await API.get('/users/institution-director-check/');
      const data = response.data;
      
      if (data.is_institution_director) {
        fetchDashboardData(data.institution_id);
      } else {
        setError('You are not authorized to access this page');
        setTimeout(() => navigate('/institution/login'), 3000);
      }
    } catch (err: any) {
      console.error('Error checking director status:', err);
      
      if (err.response?.status === 401) {
        navigate('/institution/login');
      } else {
        setError('Error checking permissions');
      }
    }
  };

  const fetchDashboardData = async (institutionId: number) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await API.get(`/institutions/institutions/${institutionId}/dashboard/`);
      const data = response.data;
      
      setInstitutionInfo(data.institution);
      setStats(data.stats);
      setLaboratories(data.laboratories || []);
      setPublicationsByYear(data.publications_by_year || []);
      setCitationsByYear(data.citations_by_year || []);
      setTopResearchers(data.top_researchers || []);
      setRecentActivity(data.recent_activity || []);
      
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      
      if (err.response?.status === 404) {
        setError('Institution not found');
      } else if (err.response?.status === 403) {
        setError('You do not have access to this institution');
      } else {
        setError('Unable to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <div className="text-red-700">{error}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with institution information */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Building2 className="w-6 h-6 text-primary-600" />
              <h1 className="text-2xl font-bold text-gray-900">{institutionInfo?.name}</h1>
              {institutionInfo?.type_display && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {institutionInfo.type_display}
                </span>
              )}
            </div>
            {institutionInfo?.ville && (
              <p className="text-gray-500 text-sm">📍 {institutionInfo.ville}</p>
            )}
            {institutionInfo?.description && (
              <p className="text-gray-600 text-sm mt-2 max-w-2xl">{institutionInfo.description}</p>
            )}
          </div>
          {institutionInfo?.website && (
            <a 
              href={institutionInfo.website} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1"
            >
              Website <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Global Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            {stats?.publications_growth !== undefined && (
              <span className={`text-sm font-medium ${stats.publications_growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {stats.publications_growth >= 0 ? '↑' : '↓'} {Math.abs(stats.publications_growth)}%
              </span>
            )}
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{stats?.total_laboratories || 0}</h3>
          <p className="text-sm text-gray-500 mt-1">Laboratories</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-green-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{stats?.total_publications?.toLocaleString() || 0}</h3>
          <p className="text-sm text-gray-500 mt-1">Total Publications</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{stats?.total_citations?.toLocaleString() || 0}</h3>
          <p className="text-sm text-gray-500 mt-1">Total Citations</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-orange-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{stats?.total_researchers || 0}</h3>
          <p className="text-sm text-gray-500 mt-1">Researchers</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Publications Over Time */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary-600" />
            Publications Over Time
          </h3>
          {publicationsByYear.length === 0 || publicationsByYear.every(d => d.publications === 0) ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <FileText className="w-12 h-12 text-gray-300 mb-3" />
              <p>No publication data available</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={publicationsByYear}>
                <defs>
                  <linearGradient id="colorPublications" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="year" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} allowDecimals={false} />
                <Tooltip formatter={(value: any) => [`${value} publications`, 'Publications']} />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="publications" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorPublications)"
                  name="Publications"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Citations Over Time */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-600" />
            Citations Over Time
          </h3>
          {citationsByYear.length === 0 || citationsByYear.every(d => d.citations === 0) ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <TrendingUp className="w-12 h-12 text-gray-300 mb-3" />
              <p>No citation data available</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={citationsByYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="year" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} allowDecimals={false} />
                <Tooltip formatter={(value: any) => [`${value} citations`, 'Citations']} />
                <Legend />
                <Bar dataKey="citations" fill="#10b981" radius={[8, 8, 0, 0]} name="Citations" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Laboratories Ranking */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary-600" />
            Institution Laboratories
          </h3>
          <span className="text-sm text-gray-500">{laboratories.length} laboratories</span>
        </div>
        
        {laboratories.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Building2 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No laboratories associated with this institution</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Laboratory</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Director</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Citations</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Researchers</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Avg H-Index</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {laboratories.map((lab, index) => (
                  <tr key={lab.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 ${
                          index === 0 ? 'bg-yellow-100 text-yellow-600' :
                          index === 1 ? 'bg-gray-100 text-gray-600' :
                          index === 2 ? 'bg-orange-100 text-orange-600' :
                          'bg-blue-100 text-blue-600'
                        }`}>
                          {index === 0 ? <Award className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{lab.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{lab.manager || 'Not assigned'}</td>
                    <td className="px-6 py-4 text-center text-sm font-semibold text-gray-900">{lab.publications.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{lab.citations.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{lab.researchers}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                        <Star className="w-3 h-3 mr-1" />
                        {lab.h_index_avg || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => navigate(`/laboratory/dashboard/${lab.id}`)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                      >
                        View Details →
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
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-primary-600" />
            Top Researchers by H-Index
          </h3>
        </div>
        
        {topResearchers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No researchers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Researcher</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Laboratory</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Research Field</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">H-Index</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {topResearchers.map((researcher) => {
                  // Générer un dégradé unique basé sur le nom du chercheur
                  const avatarStyle = getAvatarGradient(researcher.name);
                  const initials = getInitials(researcher.name);
                  
                  return (
                    <tr key={researcher.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div 
                            className="w-10 h-10 rounded-full text-white flex items-center justify-center font-semibold text-sm mr-3 shadow-sm"
                            style={avatarStyle}
                          >
                            {initials || '?'}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{researcher.name}</div>
                          </div>
                        </div>
                       </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{researcher.laboratory || '—'}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                          {researcher.research_field || 'Not specified'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-900">{researcher.publication_count}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                          <Award className="w-3 h-3 mr-1" />
                          {researcher.h_index}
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

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" />
              Recent Publications
            </h3>
          </div>
          <div className="divide-y divide-gray-200">
            {recentActivity.map((pub, index) => (
              <div key={index} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{pub.title}</p>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-xs text-gray-500">{pub.laboratory}</span>
                      <span className="text-xs text-gray-400">{pub.year}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                      <BookOpen className="w-3 h-3 mr-1" />
                      {pub.citations} citations
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};