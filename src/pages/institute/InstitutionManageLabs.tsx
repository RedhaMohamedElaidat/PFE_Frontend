// pages/institution/InstitutionManageLabs.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Building2,
  Plus,
  Edit,
  Trash2,
  Users,
  FileText,
  TrendingUp,
  Award,
  X,
  Check,
  Loader,
  AlertCircle,
  Search,
  ChevronRight,
  Star,
  RefreshCw,
  ExternalLink,
  UserCheck,
  UserX,
  Mail,
  BookOpen
} from 'lucide-react';
import API from '../../services/api';

interface Laboratory {
  id: number;
  name: string;
  manager: string;
  manager_id?: number;
  publications: number;
  citations: number;
  researchers: number;
  teams: number;
  h_index_avg: number;
  description?: string;
  website?: string;
  created_at?: string;
}

interface AvailableUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  h_index: number;
  research_field: string;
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

export const InstitutionManageLabs: React.FC = () => {
  const navigate = useNavigate();
  const { institutionId } = useParams<{ institutionId: string }>();
  
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([]);
  const [institutionInfo, setInstitutionInfo] = useState<InstitutionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedLab, setSelectedLab] = useState<Laboratory | null>(null);
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    website: '',
    manager_id: ''
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  
  // Search and sort states
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'publications' | 'researchers' | 'h_index_avg'>('publications');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // User search in modal
  const [userSearchTerm, setUserSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, [institutionId]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch institution info
      const instResponse = await API.get(`/institutions/institutions/${institutionId}/`);
      setInstitutionInfo(instResponse.data);
      
      // Fetch laboratories with stats
      const labsResponse = await API.get(`/institutions/institutions/${institutionId}/dashboard/`);
      setLaboratories(labsResponse.data.laboratories || []);
      
      // Fetch available users (users who are not LabManager or TeamLeader)
      const usersResponse = await API.get(`/institutions/institutions/${institutionId}/available-users/`);
      setAvailableUsers(usersResponse.data);
      
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.response?.data?.error || 'Unable to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLab = async () => {
    if (!formData.name.trim()) {
      setFormError('Laboratory name is required');
      return;
    }
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const response = await API.post(`/institutions/institutions/${institutionId}/create-laboratory/`, {
        name: formData.name,
        description: formData.description,
        website: formData.website,
        manager_id: formData.manager_id ? parseInt(formData.manager_id) : null
      });
      
      if (response.data.success) {
        setIsCreateModalOpen(false);
        resetForm();
        fetchData();
      } else {
        setFormError(response.data.error || 'Error creating laboratory');
      }
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Error creating laboratory');
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateLab = async () => {
    if (!selectedLab) return;
    if (!formData.name.trim()) {
      setFormError('Laboratory name is required');
      return;
    }
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const response = await API.put(`/institutions/institutions/${institutionId}/update-laboratory/${selectedLab.id}/`, {
        name: formData.name,
        description: formData.description,
        website: formData.website,
        manager_id: formData.manager_id ? parseInt(formData.manager_id) : null
      });
      
      if (response.data.success) {
        setIsEditModalOpen(false);
        resetForm();
        fetchData();
      } else {
        setFormError(response.data.error || 'Error updating laboratory');
      }
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Error updating laboratory');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteLab = async () => {
    if (!selectedLab) return;
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const response = await API.delete(`/institutions/institutions/${institutionId}/delete-laboratory/${selectedLab.id}/`);
      
      if (response.data.success) {
        setIsDeleteModalOpen(false);
        setSelectedLab(null);
        fetchData();
      } else {
        setFormError(response.data.error || 'Error deleting laboratory');
      }
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Error deleting laboratory');
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (lab: Laboratory) => {
    setSelectedLab(lab);
    setFormData({
      name: lab.name,
      description: lab.description || '',
      website: lab.website || '',
      manager_id: lab.manager_id ? String(lab.manager_id) : ''
    });
    setUserSearchTerm('');
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (lab: Laboratory) => {
    setSelectedLab(lab);
    setIsDeleteModalOpen(true);
  };

  const openViewModal = (lab: Laboratory) => {
    setSelectedLab(lab);
    setIsViewModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      website: '',
      manager_id: ''
    });
    setFormError(null);
    setSelectedLab(null);
    setUserSearchTerm('');
  };

  const handleSort = (field: 'name' | 'publications' | 'researchers' | 'h_index_avg') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const getSortedLaboratories = () => {
    const filtered = laboratories.filter(lab =>
      lab.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lab.manager && lab.manager.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    
    return filtered.sort((a, b) => {
      let aVal: any;
      let bVal: any;
      
      switch (sortBy) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'publications':
          aVal = a.publications;
          bVal = b.publications;
          break;
        case 'researchers':
          aVal = a.researchers;
          bVal = b.researchers;
          break;
        case 'h_index_avg':
          aVal = a.h_index_avg;
          bVal = b.h_index_avg;
          break;
        default:
          aVal = a.publications;
          bVal = b.publications;
      }
      
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });
  };

  // Filtrer les utilisateurs disponibles par recherche
  const filteredAvailableUsers = availableUsers.filter(user =>
    user.full_name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    user.research_field.toLowerCase().includes(userSearchTerm.toLowerCase())
  );

  const sortedLaboratories = getSortedLaboratories();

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
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Building2 className="w-6 h-6 text-primary-600" />
              <h1 className="text-2xl font-bold text-gray-900">Manage Laboratories</h1>
              {institutionInfo && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {institutionInfo.name}
                </span>
              )}
            </div>
            <p className="text-gray-500 text-sm">
              Create, edit, and manage all laboratories within your institution
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchData}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
                onClick={() => {
                    resetForm();
                    setIsCreateModalOpen(true);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                <Plus className="w-4 h-4" />
                New Laboratory
                </button>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search laboratories by name or director..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-500 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleSort('name')}
              className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                sortBy === 'name' ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
            </button>
            <button
              onClick={() => handleSort('publications')}
              className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                sortBy === 'publications' ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Publications {sortBy === 'publications' && (sortOrder === 'asc' ? '↑' : '↓')}
            </button>
            <button
              onClick={() => handleSort('researchers')}
              className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                sortBy === 'researchers' ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Researchers {sortBy === 'researchers' && (sortOrder === 'asc' ? '↑' : '↓')}
            </button>
            <button
              onClick={() => handleSort('h_index_avg')}
              className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                sortBy === 'h_index_avg' ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              H-Index {sortBy === 'h_index_avg' && (sortOrder === 'asc' ? '↑' : '↓')}
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{laboratories.length}</p>
              <p className="text-xs text-gray-500">Total Laboratories</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {laboratories.reduce((sum, lab) => sum + lab.researchers, 0)}
              </p>
              <p className="text-xs text-gray-500">Total Researchers</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {laboratories.reduce((sum, lab) => sum + lab.publications, 0).toLocaleString()}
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
                {laboratories.reduce((sum, lab) => sum + lab.citations, 0).toLocaleString()}
              </p>
              <p className="text-xs text-gray-500">Total Citations</p>
            </div>
          </div>
        </div>
      </div>

      {/* Laboratories Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary-600" />
            All Laboratories
          </h3>
          <span className="text-sm text-gray-500">{sortedLaboratories.length} laboratories</span>
        </div>
        
        {sortedLaboratories.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Building2 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No laboratories found</p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="mt-3 text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                Clear search →
              </button>
            )}
            {!searchTerm && (
              <button
                onClick={() => {
                  resetForm();
                  setIsCreateModalOpen(true);
                }}
                className="mt-3 text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                Create your first laboratory →
              </button>
            )}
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
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Teams</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Avg H-Index</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedLaboratories.map((lab, index) => (
                  <tr key={lab.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center cursor-pointer" onClick={() => openViewModal(lab)}>
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 ${
                          index === 0 ? 'bg-yellow-100 text-yellow-600' :
                          index === 1 ? 'bg-gray-100 text-gray-600' :
                          index === 2 ? 'bg-orange-100 text-orange-600' :
                          'bg-blue-100 text-blue-600'
                        }`}>
                          {index === 0 ? <Award className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{lab.name}</div>
                          {lab.website && (
                            <a 
                              href={lab.website} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-xs text-primary-600 hover:underline flex items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {lab.website.replace('https://', '').replace('http://', '').substring(0, 30)}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{lab.manager || 'Not assigned'}</td>
                    <td className="px-6 py-4 text-center text-sm font-semibold text-gray-900">{lab.publications.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{lab.citations.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{lab.researchers}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{lab.teams}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                        <Star className="w-3 h-3 mr-1" />
                        {lab.h_index_avg || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openViewModal(lab)}
                          className="p-1 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(lab)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(lab)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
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
        )}
      </div>

      {/* View Laboratory Modal with Blur */}
      {isViewModalOpen && selectedLab && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Laboratory Details</h2>
              <button
                onClick={() => {
                  setIsViewModalOpen(false);
                  setSelectedLab(null);
                }}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
                  <Building2 className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900">{selectedLab.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm text-gray-500">Director:</span>
                    <span className="text-sm font-medium text-gray-700">{selectedLab.manager || 'Not assigned'}</span>
                  </div>
                  {selectedLab.website && (
                    <a 
                      href={selectedLab.website} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-sm text-primary-600 hover:underline flex items-center gap-1 mt-1"
                    >
                      {selectedLab.website}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <button
                  onClick={() => {
                    setIsViewModalOpen(false);
                    openEditModal(selectedLab);
                  }}
                  className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700 transition-colors flex items-center gap-1"
                >
                  <Edit className="w-3 h-3" />
                  Edit
                </button>
              </div>
              
              {selectedLab.description && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Description</h4>
                  <p className="text-sm text-gray-600">{selectedLab.description}</p>
                </div>
              )}
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <FileText className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedLab.publications.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Publications</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <TrendingUp className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedLab.citations.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Citations</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <Users className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedLab.researchers}</p>
                  <p className="text-xs text-gray-500">Researchers</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <Users className="w-5 h-5 text-orange-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedLab.teams}</p>
                  <p className="text-xs text-gray-500">Teams</p>
                </div>
              </div>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => navigate(`/laboratory/dashboard/${selectedLab.id}`)}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
                >
                  Go to Laboratory Dashboard →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Laboratory Modal with Blur and User Selection */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-xl font-semibold text-gray-900">Create New Laboratory</h2>
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  resetForm();
                }}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                  <p className="text-sm text-red-700">{formError}</p>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Laboratory Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                  placeholder="e.g., Artificial Intelligence Lab"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                  placeholder="Laboratory description..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Website
                </label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                  placeholder="https://..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Laboratory Director
                </label>
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search researchers by name, email or field..."
                    value={userSearchTerm}
                    onChange={(e) => setUserSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-500 text-sm"
                  />
                </div>
                
                <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
                  {filteredAvailableUsers.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">
                      <UserX className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm">No available researchers found</p>
                      <p className="text-xs mt-1">Researchers must not be Lab Manager or Team Leader</p>
                    </div>
                  ) : (
                    filteredAvailableUsers.map(user => (
                      <button
                        key={user.id}
                        onClick={() => {
                          setFormData({ ...formData, manager_id: String(user.id) });
                          setUserSearchTerm('');
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0 ${
                          formData.manager_id === String(user.id) ? 'bg-primary-50 border-l-4 border-l-primary-500' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-semibold text-sm">
                            {user.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-gray-900">{user.full_name}</p>
                              {formData.manager_id === String(user.id) && (
                                <Check className="w-4 h-4 text-primary-600" />
                              )}
                            </div>
                            <p className="text-xs text-gray-500">{user.email}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">
                                <Star className="w-3 h-3 mr-0.5" />
                                H-Index: {user.h_index}
                              </span>
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
                                <BookOpen className="w-3 h-3 mr-0.5" />
                                {user.research_field}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  <UserCheck className="w-3 h-3 inline mr-1" />
                  Only researchers who are not already Lab Managers or Team Leaders are shown
                </p>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 sticky bottom-0 bg-white">
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  resetForm();
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateLab}
                disabled={formLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                {formLoading ? <Loader className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Create Laboratory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Laboratory Modal with Blur and User Selection */}
      {isEditModalOpen && selectedLab && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-xl font-semibold text-gray-900">Edit Laboratory</h2>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  resetForm();
                }}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                  <p className="text-sm text-red-700">{formError}</p>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Laboratory Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Website
                </label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Laboratory Director
                </label>
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search researchers by name, email or field..."
                    value={userSearchTerm}
                    onChange={(e) => setUserSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-500 text-sm"
                  />
                </div>
                
                <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
                  <button
                    onClick={() => setFormData({ ...formData, manager_id: '' })}
                    className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 ${
                      formData.manager_id === '' ? 'bg-primary-50 border-l-4 border-l-primary-500' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center font-semibold text-sm">
                        <UserX className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-900">No Director</p>
                          {formData.manager_id === '' && (
                            <Check className="w-4 h-4 text-primary-600" />
                          )}
                        </div>
                        <p className="text-xs text-gray-500">Laboratory will have no director assigned</p>
                      </div>
                    </div>
                  </button>
                  
                  {filteredAvailableUsers.map(user => (
                    <button
                      key={user.id}
                      onClick={() => {
                        setFormData({ ...formData, manager_id: String(user.id) });
                        setUserSearchTerm('');
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0 ${
                        formData.manager_id === String(user.id) ? 'bg-primary-50 border-l-4 border-l-primary-500' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-semibold text-sm">
                          {user.full_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900">{user.full_name}</p>
                            {formData.manager_id === String(user.id) && (
                              <Check className="w-4 h-4 text-primary-600" />
                            )}
                          </div>
                          <p className="text-xs text-gray-500">{user.email}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">
                              <Star className="w-3 h-3 mr-0.5" />
                              H-Index: {user.h_index}
                            </span>
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
                              <BookOpen className="w-3 h-3 mr-0.5" />
                              {user.research_field}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Current director: {selectedLab.manager || 'None'}
                </p>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 sticky bottom-0 bg-white">
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  resetForm();
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateLab}
                disabled={formLoading}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm flex items-center gap-2 disabled:opacity-50"
              >
                {formLoading ? <Loader className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Laboratory Modal with Blur */}
      {isDeleteModalOpen && selectedLab && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Delete Laboratory</h2>
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedLab(null);
                  setFormError(null);
                }}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <div className="p-6">
              {formError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 mb-4">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                  <p className="text-sm text-red-700">{formError}</p>
                </div>
              )}
              
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-8 h-8 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Delete "{selectedLab.name}"?
                </h3>
                <p className="text-gray-500 text-sm mb-4">
                  This action cannot be undone. All teams, researchers, and data associated with this laboratory will be permanently deleted.
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-800">
                    ⚠️ Warning: This will delete {selectedLab.researchers} researchers, {selectedLab.teams} teams, and {selectedLab.publications} publications.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedLab(null);
                  setFormError(null);
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteLab}
                disabled={formLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm flex items-center gap-2 disabled:opacity-50"
              >
                {formLoading ? <Loader className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete Laboratory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};