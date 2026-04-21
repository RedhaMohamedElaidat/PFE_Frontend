// pages/institution/ResearchersInstitution.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Users,
  Search,
  Star,
  BookOpen,
  TrendingUp,
  Globe,
  Mail,
  Building2,
  Award,
  BarChart3,
  Download,
  RefreshCw,
  UserX,
  Loader,
  AlertCircle,
  FileText,
  ExternalLink,
  Eye,
  X,
  ChevronDown
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import API from '../../services/api';

// ✅ CORRECTION DE L'INTERFACE - laboratory et team peuvent être null
interface Researcher {
  id: number;
  user_id: number;
  name: string;
  full_name: string;
  email: string;
  h_index: number;
  research_field: string;
  publication_count: number;
  laboratory?: string | null;
  team?: string | null;
  orcid?: string | null;
}

interface Publication {
  id: number;
  title: string;
  publication_year: number;
  citation_count: number;
  doi?: string;
}

interface PublicationStats {
  total_publications: number;
  total_citations: number;
  avg_citations: number;
  publications_by_year: { year: number; count: number }[];
  citations_by_year: { year: number; citations: number }[];
  top_publications: Publication[];
}

export const ResearchersInstitution: React.FC = () => {
  const navigate = useNavigate();
  const { institutionId } = useParams<{ institutionId: string }>();
  
  const [researchers, setResearchers] = useState<Researcher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedResearcher, setSelectedResearcher] = useState<Researcher | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [researcherDetails, setResearcherDetails] = useState<{
    publications: Publication[];
    stats: PublicationStats | null;
  }>({ publications: [], stats: null });
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [sortBy, setSortBy] = useState<'h_index' | 'publications' | 'name'>('h_index');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    fetchResearchers();
  }, [institutionId]);

  const fetchResearchers = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Essayer d'abord l'endpoint dashboard
      const response = await API.get(`/institutions/institutions/${institutionId}/dashboard/`);
      const data = response.data;
      
      // ✅ CORRECTION: Transformer les données avec des valeurs par défaut et null accepté
      const researchersData: Researcher[] = (data.top_researchers || []).map((r: any) => ({
        id: r.id || 0,
        user_id: r.id || 0,
        name: r.name || 'Unknown',
        full_name: r.name || 'Unknown',
        email: r.email || '',
        h_index: r.h_index || 0,
        research_field: r.research_field || 'Non spécifié',
        publication_count: r.publication_count || 0,
        laboratory: r.laboratory || null,
        team: r.team || null,
        orcid: r.orcid || null
      }));
      
      setResearchers(researchersData);
      
    } catch (err: any) {
      console.error('Error fetching researchers:', err);
      
      // Fallback: Essayer getAllResearchers
      try {
        const fallbackResponse = await API.get(`/users/researchers/all/`);
        const fallbackData = fallbackResponse.data;
        
        // ✅ CORRECTION: Transformer les données du fallback
        const researchersData: Researcher[] = (Array.isArray(fallbackData) ? fallbackData : []).map((r: any) => ({
          id: r.user_id || 0,
          user_id: r.user_id || 0,
          name: r.full_name || r.username || 'Unknown',
          full_name: r.full_name || r.username || 'Unknown',
          email: r.email || '',
          h_index: r.h_index || 0,
          research_field: r.research_field || 'Non spécifié',
          publication_count: r.publication_count || 0,
          laboratory: null,
          team: null,
          orcid: r.orcid || null
        }));
        
        setResearchers(researchersData);
      } catch (fallbackErr) {
        setError('Unable to load researchers');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchResearcherPublications = async (researcher: Researcher) => {
    setLoadingDetails(true);
    try {
      let publications: Publication[] = [];
      
      // Essayer de récupérer les publications du chercheur
      try {
        const pubsResponse = await API.get(`/publications/publications/by-researcher/?user_id=${researcher.user_id}`);
        publications = pubsResponse.data.publications || [];
      } catch (err) {
        console.log('Could not fetch publications, using empty array');
        publications = [];
      }
      
      // Calculer les statistiques
      const totalPublications = publications.length;
      const totalCitations = publications.reduce((sum, p) => sum + (p.citation_count || 0), 0);
      const avgCitations = totalPublications > 0 ? totalCitations / totalPublications : 0;
      
      // Publications par année
      const yearMap = new Map<number, number>();
      const citationYearMap = new Map<number, number>();
      
      publications.forEach(pub => {
        const year = pub.publication_year;
        if (year) {
          yearMap.set(year, (yearMap.get(year) || 0) + 1);
          citationYearMap.set(year, (citationYearMap.get(year) || 0) + (pub.citation_count || 0));
        }
      });
      
      const publicationsByYear = Array.from(yearMap.entries())
        .map(([year, count]) => ({ year, count }))
        .sort((a, b) => a.year - b.year);
      
      const citationsByYear = Array.from(citationYearMap.entries())
        .map(([year, citations]) => ({ year, citations }))
        .sort((a, b) => a.year - b.year);
      
      // Top publications
      const topPublications = [...publications]
        .sort((a, b) => (b.citation_count || 0) - (a.citation_count || 0))
        .slice(0, 5);
      
      setResearcherDetails({
        publications,
        stats: {
          total_publications: totalPublications,
          total_citations: totalCitations,
          avg_citations: avgCitations,
          publications_by_year: publicationsByYear,
          citations_by_year: citationsByYear,
          top_publications: topPublications
        }
      });
      
    } catch (err) {
      console.error('Error fetching researcher publications:', err);
      setResearcherDetails({
        publications: [],
        stats: {
          total_publications: 0,
          total_citations: 0,
          avg_citations: 0,
          publications_by_year: [],
          citations_by_year: [],
          top_publications: []
        }
      });
    } finally {
      setLoadingDetails(false);
    }
  };

  const openResearcherDetails = async (researcher: Researcher) => {
    setSelectedResearcher(researcher);
    setIsDetailsModalOpen(true);
    await fetchResearcherPublications(researcher);
  };

  const filteredResearchers = researchers
    .filter(researcher =>
      researcher.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      researcher.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      researcher.research_field?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'h_index') {
        comparison = (a.h_index || 0) - (b.h_index || 0);
      } else if (sortBy === 'publications') {
        comparison = (a.publication_count || 0) - (b.publication_count || 0);
      } else {
        comparison = (a.name || '').localeCompare(b.name || '');
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

  const getAvatarColor = (name: string) => {
    const colors = [
      'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500',
      'bg-pink-500', 'bg-indigo-500', 'bg-teal-500', 'bg-red-500',
      'bg-yellow-500', 'bg-cyan-500'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = ((hash << 5) - hash) + name.charCodeAt(i);
      hash = hash & hash;
    }
    return colors[Math.abs(hash) % colors.length];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <div className="text-red-700">{error}</div>
        <button
          onClick={fetchResearchers}
          className="ml-auto px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-6 h-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Researchers</h1>
            </div>
            <p className="text-gray-500 text-sm">
              View all researchers within your institution
            </p>
          </div>
          <button
            onClick={fetchResearchers}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search researchers by name, email or research field..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="h_index">Sort by H-Index</option>
              <option value="publications">Sort by Publications</option>
              <option value="name">Sort by Name</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors flex items-center gap-1"
            >
              {sortOrder === 'asc' ? '↑ Asc' : '↓ Desc'}
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{researchers.length}</p>
              <p className="text-xs text-gray-500">Total Researchers</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {researchers.length > 0 
                  ? Math.round(researchers.reduce((sum, r) => sum + (r.h_index || 0), 0) / researchers.length)
                  : 0}
              </p>
              <p className="text-xs text-gray-500">Avg H-Index</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {researchers.reduce((sum, r) => sum + (r.publication_count || 0), 0)}
              </p>
              <p className="text-xs text-gray-500">Total Publications</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {researchers.filter(r => r.laboratory).length}
              </p>
              <p className="text-xs text-gray-500">With Laboratory</p>
            </div>
          </div>
        </div>
      </div>

      {/* Researchers Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            All Researchers
          </h3>
          <span className="text-sm text-gray-500">{filteredResearchers.length} researchers</span>
        </div>
        
        {filteredResearchers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <UserX className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No researchers found</p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                Clear search →
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Researcher</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Research Field</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Laboratory</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">H-Index</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredResearchers.map((researcher, index) => {
                  const avatarColor = getAvatarColor(researcher.name || '');
                  const initials = (researcher.name || '?')
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2);
                  
                  return (
                    <tr key={researcher.id || researcher.user_id || index} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full ${avatarColor} text-white flex items-center justify-center font-semibold text-sm shadow-sm`}>
                            {initials || '?'}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{researcher.name}</div>
                            <div className="text-xs text-gray-500">{researcher.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                          {researcher.research_field || 'Not specified'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {researcher.laboratory || '—'}
                      </td>
                      <td className="px-6 py-4 text-center text-sm font-semibold text-gray-900">
                        {researcher.publication_count || 0}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                          <Award className="w-3 h-3 mr-1" />
                          {researcher.h_index || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => openResearcherDetails(researcher)}
                          className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1 mx-auto"
                        >
                          <Eye className="w-3 h-3" />
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Researcher Details Modal */}
      {isDetailsModalOpen && selectedResearcher && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Researcher Details</h2>
                  <p className="text-white/80 text-sm">Publication statistics and metrics</p>
                </div>
              </div>
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {loadingDetails ? (
                <div className="flex items-center justify-center h-64">
                  <Loader className="w-8 h-8 animate-spin text-blue-600" />
                </div>
              ) : (
                <>
                  {/* Profile Info */}
                  <div className="flex items-start gap-4 mb-6 pb-4 border-b border-gray-200">
                    <div className={`w-16 h-16 rounded-xl ${getAvatarColor(selectedResearcher.name)} text-white flex items-center justify-center font-bold text-2xl shadow-lg`}>
                      {selectedResearcher.name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900">{selectedResearcher.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                          {selectedResearcher.research_field || 'Not specified'}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-700">
                          H-Index: {selectedResearcher.h_index || 0}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                        <Mail className="w-4 h-4" />
                        {selectedResearcher.email}
                      </div>
                    </div>
                  </div>

                  {/* Stats Cards */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <FileText className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                      <p className="text-xl font-bold text-gray-900">{researcherDetails.stats?.total_publications || 0}</p>
                      <p className="text-xs text-gray-600">Publications</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-3 text-center">
                      <TrendingUp className="w-5 h-5 text-green-600 mx-auto mb-1" />
                      <p className="text-xl font-bold text-gray-900">{researcherDetails.stats?.total_citations?.toLocaleString() || 0}</p>
                      <p className="text-xs text-gray-600">Citations</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-3 text-center">
                      <Star className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                      <p className="text-xl font-bold text-gray-900">{researcherDetails.stats?.avg_citations?.toFixed(1) || 0}</p>
                      <p className="text-xs text-gray-600">Avg per Paper</p>
                    </div>
                  </div>

                  {/* Publications Chart */}
                  {researcherDetails.stats?.publications_by_year && researcherDetails.stats.publications_by_year.length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3">Publications Over Time</h4>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <ResponsiveContainer width="100%" height={250}>
                          <BarChart data={researcherDetails.stats.publications_by_year}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis dataKey="year" stroke="#9ca3af" fontSize={12} />
                            <YAxis stroke="#9ca3af" fontSize={12} />
                            <Tooltip formatter={(value) => [`${value} publications`, 'Count']} />
                            <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Citations Chart */}
                  {researcherDetails.stats?.citations_by_year && researcherDetails.stats.citations_by_year.length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3">Citations Over Time</h4>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <ResponsiveContainer width="100%" height={250}>
                          <AreaChart data={researcherDetails.stats.citations_by_year}>
                            <defs>
                              <linearGradient id="colorCitations" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis dataKey="year" stroke="#9ca3af" fontSize={12} />
                            <YAxis stroke="#9ca3af" fontSize={12} />
                            <Tooltip formatter={(value) => [`${value} citations`, 'Count']} />
                            <Area type="monotone" dataKey="citations" stroke="#10b981" strokeWidth={2} fill="url(#colorCitations)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Top Publications */}
                  {researcherDetails.stats?.top_publications && researcherDetails.stats.top_publications.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-3">Top Cited Publications</h4>
                      <div className="space-y-2">
                        {researcherDetails.stats.top_publications.map((pub, idx) => (
                          <div key={pub.id || idx} className="bg-gray-50 rounded-lg p-3">
                            <p className="text-sm font-medium text-gray-900">{pub.title}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-xs text-gray-500">{pub.publication_year}</span>
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                                {pub.citation_count || 0} citations
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            
            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 bg-gray-50 flex-shrink-0">
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};