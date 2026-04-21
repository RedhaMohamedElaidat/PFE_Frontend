// pages/admin/AdminResearchers.tsx
import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Mail,
  Calendar,
  Award,
  RefreshCw,
  Loader,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Shield,
  X,
  UserPlus,
  Filter,
  BookOpen,
  TrendingUp,
  Link2,
  ExternalLink,
  Users as UsersIcon,
  FileText,
  Quote,
  Star,
  Clock
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import API from '../../services/api';

interface Researcher {
  publication_count: number;
  id: number;
  user: {
    user_id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    is_active: boolean;
    created_at: string;
  };
  orcid: string | null;
  research_field: string;
  h_index: number;
}

interface ResearcherStats {
  total: number;
  active: number;
  inactive: number;
  avg_h_index: number;
  total_publications: number;
}

interface Publication {
  id: number;
  title: string;
  citation_count: number;
  publication_year: number;
  journal?: string;
}

interface UserWithoutResearcher {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}

export const AdminResearchers: React.FC = () => {
  const [researchers, setResearchers] = useState<Researcher[]>([]);
  const [filteredResearchers, setFilteredResearchers] = useState<Researcher[]>([]);
  const [stats, setStats] = useState<ResearcherStats>({
    total: 0,
    active: 0,
    inactive: 0,
    avg_h_index: 0,
    total_publications: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [selectedResearcher, setSelectedResearcher] = useState<Researcher | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Add researcher states
  const [usersWithoutResearcher, setUsersWithoutResearcher] = useState<UserWithoutResearcher[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [newResearcherData, setNewResearcherData] = useState({
    orcid: '',
    research_field: ''
  });
  const [addFormErrors, setAddFormErrors] = useState<Record<string, string>>({});
  
  // View researcher details states
  const [researcherPublications, setResearcherPublications] = useState<Publication[]>([]);
  const [researcherCollaborators, setResearcherCollaborators] = useState<number>(0);
  const [mostCitedPublications, setMostCitedPublications] = useState<Publication[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    fetchResearchers();
    fetchUsersWithoutResearcher();
  }, []);

  useEffect(() => {
    filterResearchers();
  }, [searchTerm, statusFilter, researchers]);

  const fetchResearchers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await API.get('/users/admin/researchers/');
      const researchersData = response.data;
      setResearchers(researchersData);
      
      const active = researchersData.filter((r: Researcher) => r.user.is_active).length;
      const inactive = researchersData.filter((r: Researcher) => !r.user.is_active).length;
      const avgHIndex = researchersData.reduce((sum: number, r: Researcher) => sum + (r.h_index || 0), 0) / (researchersData.length || 1);
      const totalPubs = researchersData.reduce((sum: number, r: Researcher) => sum + (r.publication_count || 0), 0);
      
      setStats({
        total: researchersData.length,
        active,
        inactive,
        avg_h_index: Math.round(avgHIndex * 10) / 10,
        total_publications: totalPubs
      });
    } catch (err: any) {
      console.error('Error fetching researchers:', err);
      setError(err.response?.data?.error || 'Unable to load researchers');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsersWithoutResearcher = async () => {
  try {
    // 1. Récupérer tous les chercheurs existants
    const researchersResponse = await API.get('/users/admin/researchers/');
    const researchersData = researchersResponse.data;
    
    // 2. Récupérer tous les utilisateurs (via l'endpoint admin)
    const usersResponse = await API.get('/users/admin/users/');
    const allUsers = usersResponse.data;
    
    // 3. Créer un Set des IDs des utilisateurs qui sont déjà chercheurs
    const researcherUserIds = new Set(researchersData.map((r: Researcher) => r.user.user_id));
    
    // 4. Filtrer les utilisateurs qui ne sont pas chercheurs et ne sont pas superusers
    const usersWithout = allUsers.filter((user: any) => 
      !researcherUserIds.has(user.user_id) && 
      !user.is_superuser &&
      user.username !== 'admin'
    );
    
    setUsersWithoutResearcher(usersWithout);
    console.log('Users without researcher profile:', usersWithout.length);
  } catch (err) {
    console.error('Error fetching users:', err);
  }
};

  const fetchResearcherDetails = async (researcherId: number) => {
    setLoadingDetails(true);
    try {
      const publicationsResponse = await API.get(`/users/admin/researchers/${researcherId}/publications/`);
      const publications = publicationsResponse.data;
      setResearcherPublications(publications);
      
      const sortedByCitations = [...publications].sort((a, b) => b.citation_count - a.citation_count);
      setMostCitedPublications(sortedByCitations.slice(0, 5));
      
      const collaborators = new Set();
      setResearcherCollaborators(collaborators.size);
    } catch (err) {
      console.error('Error fetching researcher details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const filterResearchers = () => {
    let filtered = [...researchers];
    
    if (statusFilter === 'active') {
      filtered = filtered.filter(researcher => researcher.user.is_active);
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter(researcher => !researcher.user.is_active);
    }
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(researcher =>
        researcher.user.username.toLowerCase().includes(term) ||
        researcher.user.email.toLowerCase().includes(term) ||
        `${researcher.user.first_name} ${researcher.user.last_name}`.toLowerCase().includes(term) ||
        (researcher.research_field && researcher.research_field.toLowerCase().includes(term)) ||
        (researcher.orcid && researcher.orcid.toLowerCase().includes(term))
      );
    }
    
    setFilteredResearchers(filtered);
    setCurrentPage(1);
  };

  const handleDeleteResearcher = async () => {
    if (!selectedResearcher) return;
    
    setIsSubmitting(true);
    try {
      await API.delete(`/users/admin/researchers/${selectedResearcher.id}/`);
      await fetchResearchers();
      setShowDeleteModal(false);
      setSelectedResearcher(null);
    } catch (err: any) {
      console.error('Error deleting researcher:', err);
      alert('Error deleting researcher: ' + (err.response?.data?.error || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditResearcher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResearcher) return;
    
    setIsSubmitting(true);
    try {
      await API.put(`/users/admin/researchers/${selectedResearcher.id}/`, {
        research_field: selectedResearcher.research_field,
        orcid: selectedResearcher.orcid
      });
      await fetchResearchers();
      setShowEditModal(false);
      setSelectedResearcher(null);
    } catch (err: any) {
      console.error('Error updating researcher:', err);
      alert('Error updating researcher: ' + (err.response?.data?.error || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddResearcher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setAddFormErrors({ user: 'Please select a user' });
      return;
    }
    
    setIsSubmitting(true);
    setAddFormErrors({});
    
    try {
      await API.post('/users/upgrade-to-researcher/', {
        user_id: selectedUserId,
        orcid: newResearcherData.orcid || null,
        research_field: newResearcherData.research_field || ''
      });
      await fetchResearchers();
      await fetchUsersWithoutResearcher();
      setShowAddModal(false);
      resetAddForm();
    } catch (err: any) {
      console.error('Error adding researcher:', err);
      setAddFormErrors({ general: err.response?.data?.error || 'Error adding researcher' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetAddForm = () => {
    setSelectedUserId(null);
    setNewResearcherData({ orcid: '', research_field: '' });
    setAddFormErrors({});
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getHIndexColor = (hIndex: number) => {
    if (hIndex >= 50) return 'text-purple-600 bg-purple-100';
    if (hIndex >= 30) return 'text-blue-600 bg-blue-100';
    if (hIndex >= 15) return 'text-green-600 bg-green-100';
    if (hIndex >= 5) return 'text-yellow-600 bg-yellow-100';
    return 'text-gray-600 bg-gray-100';
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredResearchers.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredResearchers.length / itemsPerPage);

  const statCards = [
    { label: 'Total Researchers', value: stats.total, icon: Users, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-600' },
    { label: 'Active Researchers', value: stats.active, icon: CheckCircle, color: 'green', bg: 'bg-green-50', text: 'text-green-600' },
    { label: 'Inactive Researchers', value: stats.inactive, icon: XCircle, color: 'red', bg: 'bg-red-50', text: 'text-red-600' },
    { label: 'Average H-Index', value: stats.avg_h_index, icon: Award, color: 'purple', bg: 'bg-purple-50', text: 'text-purple-600', suffix: '' },
  ];

  const modalBackdropStyle = {
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)'
  };

  if (loading) {
    return (
      <AdminLayout title="Researchers Management" subtitle="Manage all researchers in the platform">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-500">Loading researchers...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Researchers Management" subtitle="Manage and control all researchers in the platform">
      <div className="space-y-6">
        {/* Info Banner */}
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Award className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-purple-800">Researchers Overview</p>
              <p className="text-xs text-purple-600">Manage researcher profiles, track H-index, and monitor their publications.</p>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <div className="text-sm text-red-700 flex-1">{error}</div>
              <button 
                onClick={fetchResearchers} 
                className="px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {statCards.map((card, idx) => (
            <div key={idx} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{card.label}</p>
                  <h3 className="text-2xl font-bold text-gray-900">
                    {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
                  </h3>
                </div>
                <div className={`w-12 h-12 ${card.bg} rounded-xl flex items-center justify-center`}>
                  <card.icon className={`w-6 h-6 ${card.text}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters and Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex flex-col lg:flex-row gap-4 justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search researchers by name, email, ORCID or research field..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                  statusFilter === 'all'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Filter className="w-3 h-3" />
                All
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                  statusFilter === 'active'
                    ? 'bg-green-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <CheckCircle className="w-3 h-3" />
                Active
              </button>
              <button
                onClick={() => setStatusFilter('inactive')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                  statusFilter === 'inactive'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <XCircle className="w-3 h-3" />
                Inactive
              </button>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={fetchResearchers}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-all duration-200 flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-blue-800 transition-all duration-200 flex items-center gap-2 shadow-md"
              >
                <UserPlus className="w-4 h-4" />
                Add Researcher
              </button>
            </div>
          </div>
        </div>

        {/* Researchers Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Researcher</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">ORCID</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Research Field</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">H-Index</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {currentItems.map((researcher) => (
                  <tr key={researcher.id} className="hover:bg-gray-50 transition-colors duration-150 group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center font-semibold text-sm shadow-md">
                          {researcher.user.first_name?.[0]?.toUpperCase() || researcher.user.username[0]?.toUpperCase() || 'R'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {researcher.user.first_name || researcher.user.last_name 
                              ? `${researcher.user.first_name} ${researcher.user.last_name}`.trim() 
                              : researcher.user.username}
                          </p>
                          <p className="text-xs text-gray-500">@{researcher.user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {researcher.orcid ? (
                        <a 
                          href={`https://orcid.org/${researcher.orcid}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                        >
                          {researcher.orcid}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">
                        {researcher.research_field || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getHIndexColor(researcher.h_index)}`}>
                        <Award className="w-3 h-3" />
                        {researcher.h_index || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                        researcher.user.is_active
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {researcher.user.is_active ? (
                          <CheckCircle className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {researcher.user.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={async () => {
                            setSelectedResearcher(researcher);
                            await fetchResearcherDetails(researcher.id);
                            setShowViewModal(true);
                          }}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 hover:scale-110"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedResearcher(researcher);
                            setShowEditModal(true);
                          }}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200 hover:scale-110"
                          title="Edit Researcher"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedResearcher(researcher);
                            setShowDeleteModal(true);
                          }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 hover:scale-110"
                          title="Delete Researcher"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredResearchers.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm text-gray-500">
                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredResearchers.length)} of {filteredResearchers.length} researchers
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-all duration-200 ${
                          currentPage === pageNum
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {filteredResearchers.length === 0 && (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-10 h-10 text-gray-400" />
              </div>
              <p className="text-gray-500 font-medium">No researchers found</p>
              <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Researcher Modal */}
      {showAddModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={modalBackdropStyle}>
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowAddModal(false);
            resetAddForm();
          }}></div>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative animate-fade-in-up">
            <form onSubmit={handleAddResearcher}>
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                  <div className="p-1.5 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg">
                    <UserPlus className="w-5 h-5 text-white" />
                  </div>
                  Add Researcher
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetAddForm();
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                {addFormErrors.general && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600">
                    {addFormErrors.general}
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Select User *</label>
                  <select
                    value={selectedUserId || ''}
                    onChange={(e) => setSelectedUserId(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    required
                  >
                    <option value="">-- Select a user --</option>
                    {usersWithoutResearcher.map(user => (
                      <option key={user.user_id} value={user.user_id}>
                        {user.first_name} {user.last_name} ({user.username}) - {user.email}
                      </option>
                    ))}
                  </select>
                  {addFormErrors.user && <p className="text-xs text-red-500 mt-1">{addFormErrors.user}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">ORCID (Optional)</label>
                  <input
                    type="text"
                    value={newResearcherData.orcid}
                    onChange={(e) => setNewResearcherData({ ...newResearcherData, orcid: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="0000-0000-0000-0000"
                  />
                  <p className="text-xs text-gray-400 mt-1">Format: XXXX-XXXX-XXXX-XXXX</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Research Field (Optional)</label>
                  <input
                    type="text"
                    value={newResearcherData.research_field}
                    onChange={(e) => setNewResearcherData({ ...newResearcherData, research_field: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="e.g., Computer Science, Biology, Physics"
                  />
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 sticky bottom-0 bg-white rounded-b-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetAddForm();
                  }}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 transition-all font-medium flex items-center gap-2 shadow-md"
                >
                  {isSubmitting && <Loader className="w-4 h-4 animate-spin" />}
                  Add Researcher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Researcher Modal with Publications and Collaborators */}
      {showViewModal && selectedResearcher && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={modalBackdropStyle}>
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowViewModal(false);
            setSelectedResearcher(null);
          }}></div>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative animate-fade-in-up">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white rounded-t-2xl sticky top-0">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-600" />
                Researcher Details
              </h2>
              <button
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedResearcher(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {loadingDetails ? (
              <div className="flex items-center justify-center p-12">
                <Loader className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : (
              <>
                {/* Profile Section */}
                <div className="p-6 space-y-4 border-b border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center text-2xl font-semibold shadow-lg">
                      {selectedResearcher.user.first_name?.[0]?.toUpperCase() || selectedResearcher.user.username[0]?.toUpperCase() || 'R'}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        {selectedResearcher.user.first_name || selectedResearcher.user.last_name 
                          ? `${selectedResearcher.user.first_name} ${selectedResearcher.user.last_name}`.trim() 
                          : selectedResearcher.user.username}
                      </h3>
                      <p className="text-sm text-gray-500">@{selectedResearcher.user.username}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 truncate">{selectedResearcher.user.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg">
                      <Link2 className="w-4 h-4 text-gray-400" />
                      {selectedResearcher.orcid ? (
                        <a href={`https://orcid.org/${selectedResearcher.orcid}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-sm">
                          {selectedResearcher.orcid}
                        </a>
                      ) : (
                        <span className="text-gray-500">—</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg">
                      <BookOpen className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">{selectedResearcher.research_field || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg">
                      <TrendingUp className="w-4 h-4 text-gray-400" />
                      <span className={`font-semibold ${getHIndexColor(selectedResearcher.h_index)}`}>
                        H-Index: {selectedResearcher.h_index || 0}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">Joined: {formatDate(selectedResearcher.user.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg">
                      {selectedResearcher.user.is_active ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600" />
                      )}
                      <span className="text-gray-600">Status: {selectedResearcher.user.is_active ? 'Active' : 'Inactive'}</span>
                    </div>
                  </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-3 gap-4 px-6 py-4 bg-gray-50">
                  <div className="text-center">
                    <FileText className="w-6 h-6 text-blue-500 mx-auto mb-1" />
                    <p className="text-2xl font-bold text-gray-900">{researcherPublications.length}</p>
                    <p className="text-xs text-gray-500">Publications</p>
                  </div>
                  <div className="text-center">
                    <UsersIcon className="w-6 h-6 text-green-500 mx-auto mb-1" />
                    <p className="text-2xl font-bold text-gray-900">-</p>
                    <p className="text-xs text-gray-500">Collaborators</p>
                  </div>
                  <div className="text-center">
                    <Quote className="w-6 h-6 text-purple-500 mx-auto mb-1" />
                    <p className="text-2xl font-bold text-gray-900">
                      {researcherPublications.reduce((sum, p) => sum + (p.citation_count || 0), 0)}
                    </p>
                    <p className="text-xs text-gray-500">Total Citations</p>
                  </div>
                </div>

                {/* Most Cited Publications */}
                {mostCitedPublications.length > 0 && (
                  <div className="p-6 border-b border-gray-100">
                    <h4 className="text-md font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Star className="w-4 h-4 text-yellow-500" />
                      Most Cited Publications
                    </h4>
                    <div className="space-y-3">
                      {mostCitedPublications.map((pub, idx) => (
                        <div key={pub.id} className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">{pub.title}</p>
                              <div className="flex items-center gap-3 mt-1">
                                <span className="text-xs text-gray-500 flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {pub.publication_year}
                                </span>
                                <span className="text-xs text-blue-600 flex items-center gap-1">
                                  <Quote className="w-3 h-3" />
                                  {pub.citation_count} citations
                                </span>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-yellow-600 bg-yellow-100 px-2 py-1 rounded-full">
                              #{idx + 1}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Publications */}
                {researcherPublications.length > 0 && (
                  <div className="p-6">
                    <h4 className="text-md font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-500" />
                      All Publications ({researcherPublications.length})
                    </h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {researcherPublications.map((pub) => (
                        <div key={pub.id} className="p-2 hover:bg-gray-50 rounded-lg transition-colors">
                          <p className="text-sm text-gray-800">{pub.title}</p>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-500">{pub.publication_year}</span>
                            <span className="text-xs text-blue-600">{pub.citation_count} citations</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {researcherPublications.length === 0 && (
                  <div className="p-12 text-center text-gray-400">
                    <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No publications found for this researcher</p>
                  </div>
                )}
              </>
            )}
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end bg-gray-50 rounded-b-2xl sticky bottom-0">
              <button
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedResearcher(null);
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Researcher Modal */}
      {showEditModal && selectedResearcher && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={modalBackdropStyle}>
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowEditModal(false);
            setSelectedResearcher(null);
          }}></div>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative animate-fade-in-up">
            <form onSubmit={handleEditResearcher}>
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                  <div className="p-1.5 bg-gradient-to-r from-green-500 to-green-600 rounded-lg">
                    <Edit className="w-5 h-5 text-white" />
                  </div>
                  Edit Researcher
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedResearcher(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Research Field</label>
                  <input
                    type="text"
                    value={selectedResearcher.research_field || ''}
                    onChange={(e) => setSelectedResearcher({ ...selectedResearcher, research_field: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="e.g., Computer Science, Biology, Physics"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">ORCID</label>
                  <input
                    type="text"
                    value={selectedResearcher.orcid || ''}
                    onChange={(e) => setSelectedResearcher({ ...selectedResearcher, orcid: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="0000-0000-0000-0000"
                  />
                  <p className="text-xs text-gray-400 mt-1">Format: XXXX-XXXX-XXXX-XXXX</p>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 sticky bottom-0 bg-white rounded-b-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedResearcher(null);
                  }}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 transition-all font-medium flex items-center gap-2 shadow-md"
                >
                  {isSubmitting && <Loader className="w-4 h-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedResearcher && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={modalBackdropStyle}>
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowDeleteModal(false);
            setSelectedResearcher(null);
          }}></div>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative animate-fade-in-up">
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-red-50 to-white rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-full">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Confirm Delete</h2>
              </div>
            </div>
            <div className="p-6">
              <p className="text-gray-700">
                Are you sure you want to delete researcher <span className="font-semibold text-gray-900">
                  {selectedResearcher.user.first_name || selectedResearcher.user.last_name 
                    ? `${selectedResearcher.user.first_name} ${selectedResearcher.user.last_name}`.trim() 
                    : selectedResearcher.user.username}
                </span>?
              </p>
              <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                This will also delete the associated user account. This action cannot be undone.
              </p>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedResearcher(null);
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteResearcher}
                disabled={isSubmitting}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 disabled:opacity-50 transition-all font-medium flex items-center gap-2 shadow-md"
              >
                {isSubmitting && <Loader className="w-4 h-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSS Animation */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in-up {
          animation: fadeInUp 0.3s ease-out;
        }
      `}</style>
    </AdminLayout>
  );
};