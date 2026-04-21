import React, { useState, useEffect } from 'react';
import { TeamLayout } from '../../components/layout/teamlayout';
import { StatCard } from '../../components/common/statcard';
import { 
  Users, 
  UserPlus, 
  UserCheck, 
  Award,
  Search,
  X,
  Loader,
  AlertCircle,
  UserMinus,
  RefreshCw,
  Check,
  Trash2,
  UserX
} from 'lucide-react';
import { getTeamMembers, getTeamStats, removeTeamMember, addTeamMember, getTeams } from '../../services/api';
import * as API from '../../services/api';

interface TeamMember {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  h_index: number;
  research_field: string;
  publication_count: number;
}

interface TeamStats {
  team_name: string;
  member_count: number;
  avg_h_index: number;
  total_pubs: number;
  total_citations: number;
  leader: string | null;
}

interface AvailableUser {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  research_field: string;
  h_index: number;
  publication_count?: number;
  has_team?: boolean;
  team_id?: number;
  team_name?: string;
}

export const ManageMembers: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<{ id: number; name: string } | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamId, setTeamId] = useState<number | null>(null);
  const [availableResearchers, setAvailableResearchers] = useState<AvailableUser[]>([]);
  const [loadingResearchers, setLoadingResearchers] = useState(false);
  const [searchResearchers, setSearchResearchers] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set());
  const [addingMembers, setAddingMembers] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      window.location.href = '/team-leader/login';
      return;
    }

    const user = JSON.parse(userStr);
    if (!user.is_team_leader || !user.team_id) {
      window.location.href = '/team-leader/login';
      return;
    }

    setTeamId(user.team_id);
    fetchTeamData(user.team_id);
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  const fetchTeamData = async (id: number) => {
    setLoading(true);
    setError(null);
    
    try {
      const [membersResponse, statsResponse] = await Promise.all([
        getTeamMembers(id),
        getTeamStats(id)
      ]);
      
      setMembers(membersResponse.data);
      setStats(statsResponse.data);
    } catch (err: any) {
      console.error('Error fetching team data:', err);
      setError('Impossible de charger les données de l\'équipe');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Utiliser la même fonction que TeamSettings (qui fonctionne)
  const fetchAvailableResearchers = async () => {
    setLoadingResearchers(true);
    
    try {
      let allResearchers: any[] = [];
      
      // Récupérer tous les chercheurs
      try {
        const res = await API.getAllResearchers();
        
        if (Array.isArray(res.data)) {
          allResearchers = res.data;
        } else if (res.data?.results) {
          allResearchers = res.data.results;
        }
      } catch (err: any) {
        console.error('getAllResearchers failed:', err);
      }
      
      // Récupérer toutes les équipes pour vérifier l'appartenance
      const teamsRes = await getTeams();
      const allTeams = Array.isArray(teamsRes.data) ? teamsRes.data : teamsRes.data?.results || [];
      
      // Créer un map des utilisateurs vers leurs équipes
      const userTeamMap = new Map<number, { teamId: number; teamName: string }>();
      
      for (const team of allTeams) {
        try {
          const teamIdValue = team.ID || team.id;
          const membersRes = await getTeamMembers(teamIdValue);
          const teamMembers = membersRes.data;
          
          teamMembers.forEach((member: any) => {
            const userId = member.user_id || member.id;
            if (userId) {
              userTeamMap.set(userId, {
                teamId: teamIdValue,
                teamName: team.name
              });
            }
          });
        } catch (err) {
          // Ignorer les erreurs pour les équipes individuelles
        }
      }
      
      // Normaliser les chercheurs
      const normalizedResearchers: AvailableUser[] = allResearchers.map((r: any) => {
        const userId = r.user_id || r.user?.user_id || r.user?.id || r.id;
        const user = r.user || r;
        
        const teamInfo = userTeamMap.get(userId);
        
        return {
          user_id: Number(userId),
          username: String(user.username || ''),
          email: String(user.email || ''),
          first_name: String(user.first_name || ''),
          last_name: String(user.last_name || ''),
          full_name: String(user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || 'Unknown'),
          research_field: String(r.research_field || user.research_field || 'Non spécifié'),
          h_index: Number(r.h_index || user.h_index || 0),
          publication_count: r.publication_count !== undefined ? Number(r.publication_count) : undefined,
          has_team: teamInfo !== undefined,
          team_id: teamInfo?.teamId,
          team_name: teamInfo?.teamName,
        };
      });
      
      // Filtrer pour ne garder que ceux qui ne sont PAS déjà membres de CETTE équipe
      const memberIds = new Set(members.map(m => m.user_id));
      const available = normalizedResearchers.filter(r => !memberIds.has(r.user_id));
      
      console.log('📊 Available researchers:', available.map(r => ({
        id: r.user_id,
        name: r.full_name,
        has_team: r.has_team,
        team: r.team_name
      })));
      
      setAvailableResearchers(available);
      setSelectedUsers(new Set());
      
    } catch (error: any) {
      console.error('Error in fetchAvailableResearchers:', error);
      setErrorMessage('Impossible de charger les chercheurs');
      setAvailableResearchers([]);
    } finally {
      setLoadingResearchers(false);
    }
  };

  const handleToggleSelect = (userId: number) => {
    // Ne permettre la sélection que si le chercheur n'a pas d'équipe
    const researcher = availableResearchers.find(r => r.user_id === userId);
    if (researcher?.has_team) return;
    
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleSelectAll = () => {
    const selectableResearchers = filteredResearchers.filter(r => !r.has_team);
    
    if (selectedUsers.size === selectableResearchers.length && selectableResearchers.length > 0) {
      setSelectedUsers(new Set());
    } else {
      const allIds = selectableResearchers.map(r => r.user_id);
      setSelectedUsers(new Set(allIds));
    }
  };

  const handleAddSelectedMembers = async () => {
    if (!teamId || selectedUsers.size === 0) return;
    
    setAddingMembers(true);
    let successCount = 0;
    let errorCount = 0;
    
    for (const userId of selectedUsers) {
      try {
        await addTeamMember(teamId, userId);
        successCount++;
      } catch (error: any) {
        console.error('Error adding member:', userId, error);
        errorCount++;
      }
    }
    
    await fetchTeamData(teamId);
    
    if (successCount > 0) {
      setSuccessMessage(`${successCount} membre(s) ajouté(s) avec succès`);
    }
    if (errorCount > 0) {
      setErrorMessage(`${errorCount} erreur(s) lors de l'ajout`);
    }
    
    setAddingMembers(false);
    setSelectedUsers(new Set());
    setShowAddModal(false);
  };

  const openConfirmModal = (userId: number, memberName: string) => {
    setMemberToRemove({ id: userId, name: memberName });
    setShowConfirmModal(true);
  };

  const handleConfirmRemove = async () => {
    if (!teamId || !memberToRemove) return;
    
    setShowConfirmModal(false);
    try {
      await removeTeamMember(teamId, memberToRemove.id);
      await fetchTeamData(teamId);
      setSuccessMessage(`${memberToRemove.name} a été retiré de l'équipe`);
    } catch (error) {
      console.error('Error removing member:', error);
      setErrorMessage('Erreur lors du retrait du membre');
    }
    setMemberToRemove(null);
  };

  const handleCancelRemove = () => {
    setShowConfirmModal(false);
    setMemberToRemove(null);
  };

  const getInitials = (firstName: string, lastName: string, fullName: string) => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    return fullName.slice(0, 2).toUpperCase();
  };

  const getGradient = (index: number) => {
    const gradients = [
      'from-blue-500 to-indigo-600',
      'from-green-500 to-emerald-600',
      'from-purple-500 to-violet-600',
      'from-orange-500 to-amber-600',
      'from-pink-500 to-rose-600',
      'from-cyan-500 to-teal-600',
    ];
    return gradients[index % gradients.length];
  };

  const filteredMembers = members.filter(member =>
    member.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredResearchers = availableResearchers.filter(researcher =>
    researcher.full_name.toLowerCase().includes(searchResearchers.toLowerCase()) ||
    researcher.email.toLowerCase().includes(searchResearchers.toLowerCase()) ||
    (researcher.research_field && researcher.research_field.toLowerCase().includes(searchResearchers.toLowerCase()))
  );

  const researchersWithoutTeam = filteredResearchers.filter(r => !r.has_team);
  const researchersWithTeam = filteredResearchers.filter(r => r.has_team);

  if (loading) {
    return (
      <TeamLayout title="Manage Members" subtitle="Chargement des membres...">
        <div className="flex items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      </TeamLayout>
    );
  }

  if (error) {
    return (
      <TeamLayout title="Manage Members" subtitle="Erreur">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <div className="text-red-700">{error}</div>
        </div>
      </TeamLayout>
    );
  }

  return (
    <TeamLayout 
      title="Manage Members" 
      subtitle={`${stats?.team_name || 'Team'} • ${stats?.member_count || 0} members`}
    >
      {/* Toast Messages */}
      {successMessage && (
        <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className="bg-green-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <Check className="w-5 h-5" />
            {successMessage}
          </div>
        </div>
      )}
      
      {errorMessage && (
        <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className="bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {errorMessage}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Remove */}
      {showConfirmModal && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-all duration-300"
            onClick={handleCancelRemove}
          />
          <div className="fixed inset-0 flex items-center justify-center p-4 z-50 pointer-events-none">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full pointer-events-auto animate-in fade-in zoom-in duration-200">
              <div className="p-6">
                <div className="flex items-center justify-center mb-4">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <Trash2 className="w-8 h-8 text-red-600" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                  Confirmer la suppression
                </h3>
                <p className="text-gray-600 text-center mb-6">
                  Êtes-vous sûr de vouloir retirer <span className="font-semibold">{memberToRemove?.name}</span> de l'équipe ?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleCancelRemove}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
                  >
                    Non, annuler
                  </button>
                  <button
                    onClick={handleConfirmRemove}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                  >
                    Oui, retirer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-6">
        <StatCard
          icon={Users}
          label="Total Members"
          value={stats?.member_count || 0}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={UserCheck}
          label="Team Leader"
          value={stats?.leader ? stats.leader.split(' ')[0] : 'Not Assigned'}
          iconColor="bg-success-600"
        />
        <StatCard
          icon={UserPlus}
          label="Avg H-Index"
          value={stats?.avg_h_index || 0}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={Award}
          label="Total Publications"
          value={stats?.total_pubs || 0}
          iconColor="bg-orange-600"
        />
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-xl shadow-sm mt-6">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Team Members ({filteredMembers.length})
            </h3>
            <button 
              onClick={() => {
                setShowAddModal(true);
                fetchAvailableResearchers();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              Add Member
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Research Field</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">H-Index</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMembers.map((member, index) => (
                <tr key={member.user_id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getGradient(index)} text-white flex items-center justify-center font-semibold text-sm mr-3`}>
                        {getInitials(member.first_name, member.last_name, member.full_name)}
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
                      {member.research_field || 'Non spécifié'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">{member.publication_count}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{member.h_index}</td>
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => openConfirmModal(member.user_id, member.full_name)}
                      className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove from team"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredMembers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No members found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-all duration-300"
            onClick={() => {
              setShowAddModal(false);
              setSelectedUsers(new Set());
            }}
          />
          
          <div className="fixed inset-0 flex items-center justify-center p-4 z-50 pointer-events-none">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col pointer-events-auto animate-in fade-in zoom-in duration-200">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Add Team Members</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    <span className="text-green-600 font-medium">● Green</span> = Available (no team) • 
                    <span className="text-red-500 font-medium ml-2">● Red</span> = Already in another team
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setShowAddModal(false);
                    setSelectedUsers(new Set());
                  }} 
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-6 border-b bg-gray-50">
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search researchers by name, email or research field..."
                    value={searchResearchers}
                    onChange={(e) => setSearchResearchers(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <button
                    onClick={handleSelectAll}
                    className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium"
                  >
                    <Check className="w-4 h-4" />
                    {selectedUsers.size === researchersWithoutTeam.length && researchersWithoutTeam.length > 0
                      ? 'Deselect All'
                      : 'Select All Available'}
                  </button>
                  
                  <button
                    onClick={fetchAvailableResearchers}
                    className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Researchers List */}
              <div className="flex-1 overflow-auto p-6">
                {loadingResearchers ? (
                  <div className="flex justify-center py-12">
                    <Loader className="w-8 h-8 animate-spin text-blue-600" />
                  </div>
                ) : filteredResearchers.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No researchers available to add</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Chercheurs disponibles (VERT) - sans équipe */}
                    {researchersWithoutTeam.map((researcher) => (
                      <div
                        key={researcher.user_id}
                        className={`flex items-center justify-between p-4 border rounded-lg transition-all cursor-pointer ${
                          selectedUsers.has(researcher.user_id)
                            ? 'border-green-500 bg-green-50'
                            : 'border-green-200 bg-green-50/50 hover:bg-green-100/50'
                        }`}
                        onClick={() => handleToggleSelect(researcher.user_id)}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className={`w-5 h-5 rounded border flex items-center justify-center ${
                            selectedUsers.has(researcher.user_id)
                              ? 'bg-green-600 border-green-600'
                              : 'border-green-400 bg-white'
                          }`}>
                            {selectedUsers.has(researcher.user_id) && (
                              <Check className="w-3 h-3 text-white" />
                            )}
                          </div>
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-green-600 text-white flex items-center justify-center font-semibold text-sm">
                            {getInitials(researcher.first_name, researcher.last_name, researcher.full_name)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-gray-900">{researcher.full_name}</p>
                              <span className="text-xs text-gray-500">@{researcher.username}</span>
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                Available
                              </span>
                            </div>
                            <p className="text-sm text-gray-600">{researcher.email}</p>
                            <div className="flex gap-3 mt-1">
                              {researcher.research_field && (
                                <p className="text-xs text-gray-500">
                                  📚 {researcher.research_field}
                                </p>
                              )}
                              <p className="text-xs text-gray-500">
                                📊 H-Index: {researcher.h_index}
                              </p>
                              {researcher.publication_count !== undefined && (
                                <p className="text-xs text-gray-500">
                                  📄 Publications: {researcher.publication_count}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {/* Chercheurs déjà dans une équipe (ROUGE) - non sélectionnables */}
                    {researchersWithTeam.map((researcher) => (
                      <div
                        key={researcher.user_id}
                        className="flex items-center justify-between p-4 border rounded-lg bg-red-50 border-red-200 opacity-80 cursor-not-allowed"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-5 h-5 rounded border border-red-300 bg-red-100 flex items-center justify-center">
                            <X className="w-3 h-3 text-red-500" />
                          </div>
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-red-600 text-white flex items-center justify-center font-semibold text-sm">
                            {getInitials(researcher.first_name, researcher.last_name, researcher.full_name)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-gray-700">{researcher.full_name}</p>
                              <span className="text-xs text-gray-500">@{researcher.username}</span>
                              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <UserX className="w-3 h-3" />
                                In {researcher.team_name || 'another team'}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500">{researcher.email}</p>
                            <div className="flex gap-3 mt-1">
                              {researcher.research_field && (
                                <p className="text-xs text-gray-500">
                                  📚 {researcher.research_field}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-red-600">Unavailable</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-6 border-t bg-gray-50 flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setSelectedUsers(new Set());
                  }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddSelectedMembers}
                  disabled={selectedUsers.size === 0 || addingMembers}
                  className="px-5 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
                >
                  {addingMembers ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      Add {selectedUsers.size} Member{selectedUsers.size !== 1 ? 's' : ''}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </TeamLayout>
  );
};