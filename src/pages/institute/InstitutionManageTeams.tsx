// pages/institution/InstitutionManageTeams.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Users,
  Plus,
  Edit,
  Trash2,
  X,
  Check,
  Loader,
  AlertCircle,
  Search,
  ChevronRight,
  Star,
  RefreshCw,
  UserPlus,
  Crown,
  Building2,
  BookOpen,
  UserX,
  CheckCircle
} from 'lucide-react';
import API from '../../services/api';

interface Team {
  id: number;
  name: string;
  description: string;
  laboratory: string;
  laboratory_id: number;
  team_leader: string | null;
  team_leader_id: number | null;
  members_count: number;
  publications: number;
  citations: number;
  avg_h_index: number;
  created_at?: string;
}

interface Researcher {
  user_id: number;
  id?: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  h_index: number;
  research_field: string;
  publication_count?: number;
}

interface Laboratory {
  ID: number;
  id: number;
  name: string;
}

export const InstitutionManageTeams: React.FC = () => {
  const navigate = useNavigate();
  const { institutionId } = useParams<{ institutionId: string }>();
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [allResearchers, setAllResearchers] = useState<Researcher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [allTeamMemberIds, setAllTeamMemberIds] = useState<Set<number>>(new Set());

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    laboratory_id: '',
    team_leader_id: '',
    member_ids: [] as number[]
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  
  // Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [researcherSearchTerm, setResearcherSearchTerm] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<Researcher[]>([]);
  // Ajoutez ces états avec les autres useState
const [editTeamMembers, setEditTeamMembers] = useState<any[]>([]);
const [selectedToAdd, setSelectedToAdd] = useState<number[]>([]);
const [selectedToRemove, setSelectedToRemove] = useState<number[]>([]);
const [editMemberSearchQuery, setEditMemberSearchQuery] = useState('');
const [loadingEditMembers, setLoadingEditMembers] = useState(false);
  useEffect(() => {
    fetchData();
  }, [institutionId]);

  const fetchData = async () => {
  setLoading(true);
  setError(null);
  
  try {
    console.log('=== FETCHING DATA START ===');
    
    // Fetch laboratories
    const labsResponse = await API.get(`/institutions/institutions/${institutionId}/laboratories/`);
    const labsData = Array.isArray(labsResponse.data) ? labsResponse.data : [];
    const normalizedLabs = labsData.map((lab: any) => ({
      ID: lab.ID || lab.id,
      id: lab.ID || lab.id,
      name: lab.name
    }));
    setLaboratories(normalizedLabs);
    console.log('✅ Laboratories:', normalizedLabs.length);
    
    // Fetch teams
    const teamsResponse = await API.get(`/institutions/institutions/${institutionId}/teams/`);
    setTeams(teamsResponse.data);
    console.log('📋 Teams:', teamsResponse.data.length);
    
    // Fetch ALL researchers
    const researchersResponse = await API.get(`/users/researchers/all/`);
    setAllResearchers(researchersResponse.data);
    console.log('👥 All researchers:', researchersResponse.data.length);
    
    // 🔴 IMPORTANT: Charger tous les membres des équipes
    const memberIds = new Set<number>();
    console.log('🔍 Loading team members...');
    
    for (const team of teamsResponse.data) {
      try {
        const membersRes = await API.get(`/teams/${team.id}/members/`);
        let members: any[] = [];
        if (Array.isArray(membersRes.data)) {
          members = membersRes.data;
        } else if (membersRes.data?.results) {
          members = membersRes.data.results;
        }
        console.log(`  Team "${team.name}" (ID: ${team.id}): ${members.length} members`);
        members.forEach((m: any) => {
          const userId = m.user_id || m.id;
          if (userId) memberIds.add(userId);
        });
      } catch (err) {
        console.error(`Failed to fetch members for team ${team.id}:`, err);
      }
    }
    
    setAllTeamMemberIds(memberIds);
    console.log('✅ Total unique member IDs:', Array.from(memberIds));
    
  } catch (err: any) {
    console.error('Error fetching data:', err);
    setError(err.response?.data?.error || 'Unable to load data');
  } finally {
    setLoading(false);
  }
};

  // pages/institution/InstitutionManageTeams.tsx
// Remplacez les fonctions getAvailableTeamLeaders et getAvailableMembers par celles-ci :

const getAvailableTeamLeaders = () => {
  // IDs des Team Leaders existants (dans n'importe quelle équipe)
  const existingTeamLeaderIds = new Set<number>();
  teams.forEach(team => {
    if (team.team_leader_id) {
      existingTeamLeaderIds.add(team.team_leader_id);
    }
  });
  
  // IDs des membres déjà dans des équipes
  const memberUserIds = allTeamMemberIds;
  
  console.log('=== GET AVAILABLE TEAM LEADERS ===');
  console.log('Existing Team Leaders IDs:', Array.from(existingTeamLeaderIds));
  console.log('Team Member IDs:', Array.from(memberUserIds));
  console.log('Total researchers:', allResearchers.length);
  
  if (!allResearchers || allResearchers.length === 0) {
    console.log('⚠️ No researchers data available');
    return [];
  }
  
  // Un Team Leader disponible doit:
  // 1. Ne pas être déjà Team Leader d'une autre équipe
  // 2. NE PAS être déjà membre d'une équipe (car un leader ne peut pas être membre)
  const available = allResearchers.filter(researcher => {
    if (!researcher || !researcher.user_id) return false;
    
    const userId = researcher.user_id;
    const isAlreadyTeamLeader = existingTeamLeaderIds.has(userId);
    const isAlreadyMember = memberUserIds.has(userId);
    const isAvailable = !isAlreadyTeamLeader && !isAlreadyMember;
    
    console.log(`  ${researcher.full_name || researcher.username || 'Unknown'} (ID: ${userId}): isTeamLeader=${isAlreadyTeamLeader}, isMember=${isAlreadyMember} => ${isAvailable ? '✅ AVAILABLE LEADER' : '❌ NOT AVAILABLE'}`);
    
    return isAvailable;
  });
  
  console.log('✅ Available team leaders:', available.length);
  return available;
};

const getAvailableMembers = () => {
  // IDs des Team Leaders existants (peuvent être membres d'autres équipes)
  const existingTeamLeaderIds = new Set<number>();
  teams.forEach(team => {
    if (team.team_leader_id) {
      existingTeamLeaderIds.add(team.team_leader_id);
    }
  });
  
  // IDs des membres déjà dans des équipes
  const existingMemberIds = allTeamMemberIds;
  
  console.log('=== GET AVAILABLE MEMBERS ===');
  console.log('Existing Team Leaders IDs:', Array.from(existingTeamLeaderIds));
  console.log('Existing Member IDs:', Array.from(existingMemberIds));
  console.log('Total researchers:', allResearchers.length);
  
  if (!allResearchers || allResearchers.length === 0) {
    console.log('⚠️ No researchers data available');
    return [];
  }
  
  // ✅ MODIFICATION: Un membre disponible doit:
  // 1. Ne pas être déjà membre d'une autre équipe
  // 2. PEUT être Team Leader (d'une autre équipe)
  const available = allResearchers.filter(researcher => {
    if (!researcher || !researcher.user_id) return false;
    
    const userId = researcher.user_id;
    const isAlreadyMember = existingMemberIds.has(userId);
    const isAvailable = !isAlreadyMember;
    
    console.log(`  ${researcher.full_name || researcher.username || 'Unknown'} (ID: ${userId}): isMember=${isAlreadyMember} => ${isAvailable ? '✅ AVAILABLE MEMBER' : '❌ NOT AVAILABLE'}`);
    
    return isAvailable;
  });
  
  console.log('✅ Available members:', available.length);
  return available;
};

// ==================== VARIABLES CALCULÉES ====================
// Placez ces déclarations UNE SEULE FOIS, après toutes les fonctions

const filteredTeams = teams.filter(team =>
  team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
  (team.team_leader && team.team_leader.toLowerCase().includes(searchTerm.toLowerCase())) ||
  team.laboratory.toLowerCase().includes(searchTerm.toLowerCase())
);

const availableTeamLeaders = getAvailableTeamLeaders();
const availableMembers = getAvailableMembers();

// ✅ UNE SEULE DÉCLARATION de filteredTeamLeaders
const filteredTeamLeaders = availableTeamLeaders.filter(researcher => {
  if (!researcher || !researcher.full_name) return false;
  const searchLower = researcherSearchTerm.toLowerCase();
  return researcher.full_name.toLowerCase().includes(searchLower) ||
    (researcher.email && researcher.email.toLowerCase().includes(searchLower)) ||
    (researcher.research_field && researcher.research_field.toLowerCase().includes(searchLower));
});

// ✅ UNE SEULE DÉCLARATION de filteredResearchers
const filteredResearchers = availableMembers.filter(researcher => {
  if (!researcher || !researcher.full_name) return false;
  const searchLower = researcherSearchTerm.toLowerCase();
  return researcher.full_name.toLowerCase().includes(searchLower) ||
    (researcher.email && researcher.email.toLowerCase().includes(searchLower)) ||
    (researcher.research_field && researcher.research_field.toLowerCase().includes(searchLower));
});
    // Ajoutez ces fonctions après les autres fonctions

// Fonction pour charger les membres de l'équipe à éditer
const loadTeamMembersForEdit = async (team: Team) => {
  setLoadingEditMembers(true);
  try {
    const membersRes = await API.get(`/teams/${team.id}/members/`);
    let members: any[] = [];
    if (Array.isArray(membersRes.data)) {
      members = membersRes.data;
    } else if (membersRes.data?.results) {
      members = membersRes.data.results;
    }
    setEditTeamMembers(members);
  } catch (err) {
    console.error('Failed to load team members:', err);
  } finally {
    setLoadingEditMembers(false);
  }
};

// Chercheurs disponibles pour ajout (exclut les membres actuels et les team leaders)
// Chercheurs disponibles pour ajout (exclut seulement les membres actuels)
const availableMembersForEdit = allResearchers.filter(researcher => {
  const userId = researcher.user_id;
  
  // Vérifier si déjà membre de CETTE équipe
  const isMemberOfCurrentTeam = editTeamMembers.some(m => (m.user_id || m.id) === userId);
  
  // ✅ Vérifier si déjà membre d'UNE AUTRE équipe (via allTeamMemberIds)
  const isMemberOfAnyTeam = allTeamMemberIds.has(userId);
  
  // Un chercheur est disponible s'il n'est PAS membre de CETTE équipe ET PAS membre d'UNE AUTRE équipe
  return !isMemberOfCurrentTeam && !isMemberOfAnyTeam;
});

// Filtrer avec recherche
const availableMembersForEditFiltered = availableMembersForEdit.filter(researcher => {
  if (!editMemberSearchQuery) return true;
  const query = editMemberSearchQuery.toLowerCase();
  return researcher.full_name.toLowerCase().includes(query) ||
    researcher.email.toLowerCase().includes(query);
});

const toggleAddSelection = (userId: number) => {
  setSelectedToAdd(prev =>
    prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
  );
};

const toggleRemoveSelection = (userId: number) => {
  setSelectedToRemove(prev =>
    prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
  );
};

// Modifier openEditModal pour charger les membres
const openEditModal = async (team: Team) => {
  setSelectedTeam(team);
  setFormData({
    name: team.name,
    description: team.description || '',
    laboratory_id: String(team.laboratory_id),
    team_leader_id: team.team_leader_id ? String(team.team_leader_id) : '',
    member_ids: []
  });
  setSelectedMembers([]);
  setSelectedToAdd([]);
  setSelectedToRemove([]);
  setEditMemberSearchQuery('');
  await loadTeamMembersForEdit(team);
  setIsEditModalOpen(true);
};

// Fonction pour sauvegarder les modifications (team leader + ajout/suppression membres)
const handleUpdateTeamWithMembers = async () => {
  if (!selectedTeam || !formData.name.trim()) return;
  
  setFormLoading(true);
  setFormError(null);
  
  try {
    const teamId = selectedTeam.id;
    
    // 1. Mettre à jour les infos de l'équipe
    const updateData: any = {};
    if (formData.name.trim() !== selectedTeam.name) {
      updateData.name = formData.name.trim();
    }
    if (formData.description.trim() !== (selectedTeam.description || '')) {
      updateData.description = formData.description.trim();
    }
    if (formData.team_leader_id !== String(selectedTeam.team_leader_id || '')) {
      updateData.team_leader_id = formData.team_leader_id ? parseInt(formData.team_leader_id) : null;
    }
    
    if (Object.keys(updateData).length > 0) {
      await API.put(`/teams/${teamId}/`, updateData);
    }
    
    // 2. Ajouter les nouveaux membres
    for (const userId of selectedToAdd) {
      try {
        await API.post(`/teams/${teamId}/add_member/`, { user_id: userId });
      } catch (err) {
        console.error(`Failed to add member ${userId}:`, err);
      }
    }
    
    // 3. Supprimer les membres
    for (const userId of selectedToRemove) {
      try {
        await API.post(`/teams/${teamId}/remove_member/`, { user_id: userId });
      } catch (err) {
        console.error(`Failed to remove member ${userId}:`, err);
      }
    }
    
    setSuccessMessage(`Team "${formData.name}" updated successfully`);
    setIsEditModalOpen(false);
    resetForm();
    setSelectedToAdd([]);
    setSelectedToRemove([]);
    
    await fetchData();
    
    setTimeout(() => setSuccessMessage(null), 3000);
    
  } catch (err: any) {
    console.error('Error updating team:', err);
    setFormError(err.response?.data?.error || 'Error updating team');
  } finally {
    setFormLoading(false);
  }
};

  const handleCreateTeam = async () => {
    if (!formData.name.trim()) {
      setFormError('Team name is required');
      return;
    }
    
    if (!formData.laboratory_id || formData.laboratory_id === '') {
      setFormError('Please select a laboratory');
      return;
    }
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const laboratoryId = Number(formData.laboratory_id);
      
      console.log('Creating team with laboratory ID:', laboratoryId);
      console.log('Laboratory ID type:', typeof laboratoryId);
      
      if (isNaN(laboratoryId) || laboratoryId <= 0) {
        setFormError('Invalid laboratory selection');
        setFormLoading(false);
        return;
      }
      
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        laboratory_id: laboratoryId,
        team_leader_id: formData.team_leader_id ? Number(formData.team_leader_id) : null,
        member_ids: formData.member_ids
      };
      
      console.log('Final payload:', payload);
      
      const response = await API.post(`/institutions/institutions/${institutionId}/create-team/`, payload);
      
      if (response.data.success) {
        setIsCreateModalOpen(false);
        resetForm();
        fetchData();
        setSuccessMessage(`Team "${formData.name}" created successfully`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setFormError(response.data.error || 'Error creating team');
      }
    } catch (err: any) {
      console.error('Error creating team:', err);
      setFormError(err.response?.data?.error || err.response?.data?.message || 'Error creating team');
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateTeam = async () => {
    if (!selectedTeam) return;
    if (!formData.name.trim()) {
      setFormError('Team name is required');
      return;
    }
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const response = await API.put(`/institutions/institutions/${institutionId}/update-team/${selectedTeam.id}/`, {
        name: formData.name,
        description: formData.description,
        team_leader_id: formData.team_leader_id ? parseInt(formData.team_leader_id) : null,
        member_ids: formData.member_ids
      });
      
      if (response.data.success) {
        setIsEditModalOpen(false);
        resetForm();
        fetchData();
        setSuccessMessage(`Team "${formData.name}" updated successfully`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setFormError(response.data.error || 'Error updating team');
      }
    } catch (err: any) {
      console.error('Error updating team:', err);
      setFormError(err.response?.data?.error || 'Error updating team');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!selectedTeam) return;
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const response = await API.delete(`/institutions/institutions/${institutionId}/delete-team/${selectedTeam.id}/`);
      
      if (response.data.success) {
        setIsDeleteModalOpen(false);
        setSelectedTeam(null);
        fetchData();
        setSuccessMessage(`Team "${selectedTeam.name}" deleted successfully`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setFormError(response.data.error || 'Error deleting team');
      }
    } catch (err: any) {
      console.error('Error deleting team:', err);
      setFormError(err.response?.data?.error || 'Error deleting team');
    } finally {
      setFormLoading(false);
    }
  };

  const openCreateModal = () => {
    resetForm();
    setSelectedMembers([]);
    setIsCreateModalOpen(true);
  };

  

  const openDeleteModal = (team: Team) => {
    setSelectedTeam(team);
    setIsDeleteModalOpen(true);
  };

  const openViewModal = (team: Team) => {
    setSelectedTeam(team);
    setIsViewModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      laboratory_id: '',
      team_leader_id: '',
      member_ids: []
    });
    setFormError(null);
    setSelectedTeam(null);
    setResearcherSearchTerm('');
  };

  const toggleMemberSelection = (researcher: Researcher) => {
    const researcherId = researcher.user_id;
    
    if (formData.member_ids.includes(researcherId)) {
      setFormData({
        ...formData,
        member_ids: formData.member_ids.filter(id => id !== researcherId)
      });
      setSelectedMembers(selectedMembers.filter(m => m.user_id !== researcherId));
    } else {
      setFormData({
        ...formData,
        member_ids: [...formData.member_ids, researcherId]
      });
      setSelectedMembers([...selectedMembers, researcher]);
    }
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Success Message */}
      {successMessage && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className="bg-green-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            {successMessage}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-6 h-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Manage Teams</h1>
            </div>
            <p className="text-gray-500 text-sm">
              Create, edit, and manage all research teams within your institution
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
              onClick={openCreateModal}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              New Team
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search teams by name, director or laboratory..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 text-sm"
          />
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
              <p className="text-2xl font-bold text-gray-900">{teams.length}</p>
              <p className="text-xs text-gray-500">Total Teams</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {teams.reduce((sum, team) => sum + team.members_count, 0)}
              </p>
              <p className="text-xs text-gray-500">Total Members</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Crown className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {teams.filter(t => t.team_leader).length}
              </p>
              <p className="text-xs text-gray-500">Teams with Leader</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{laboratories.length}</p>
              <p className="text-xs text-gray-500">Laboratories</p>
            </div>
          </div>
        </div>
      </div>

      {/* Teams Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            All Teams
          </h3>
          <span className="text-sm text-gray-500">{filteredTeams.length} teams</span>
        </div>
        
        {filteredTeams.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No teams found</p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                Clear search →
              </button>
            )}
            {!searchTerm && (
              <button
                onClick={openCreateModal}
                className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                Create your first team →
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Laboratory</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team Leader</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Members</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Citations</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Avg H-Index</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTeams.map((team) => (
                  <tr key={team.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center cursor-pointer" onClick={() => openViewModal(team)}>
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center mr-3">
                          <Users className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{team.name}</div>
                          {team.description && (
                            <div className="text-xs text-gray-500 truncate max-w-xs">{team.description.substring(0, 50)}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{team.laboratory}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{team.team_leader || 'Not assigned'}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{team.members_count}</td>
                    <td className="px-6 py-4 text-center text-sm font-semibold text-gray-900">{team.publications.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{team.citations.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                        <Star className="w-3 h-3 mr-1" />
                        {team.avg_h_index || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openViewModal(team)}
                          className="p-1 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(team)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(team)}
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

      {/* Create Team Modal - Design amélioré */}
{isCreateModalOpen && (
  <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
      {/* Header avec gradient */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Create New Team</h2>
            <p className="text-white/80 text-sm">Fill in the details to create a research team</p>
          </div>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(false)}
          className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      
      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto p-6">
        {formError && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">Error</p>
              <p className="text-sm text-red-700">{formError}</p>
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Colonne gauche - Informations de base */}
          <div className="space-y-5">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Team Information
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Team Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
                    placeholder="e.g., Machine Learning Research Group"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none bg-white"
                    placeholder="Brief description of the team's research focus..."
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Laboratory <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.laboratory_id}
                    onChange={(e) => setFormData({ ...formData, laboratory_id: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
                  >
                    <option value="">-- Select a laboratory --</option>
                    {laboratories.map((lab) => {
                      const labId = lab.ID || lab.id;
                      return (
                        <option key={labId} value={String(labId)}>
                          {lab.name}
                        </option>
                      );
                    })}
                  </select>
                  {laboratories.length === 0 && (
                    <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      No laboratories available. Please create a laboratory first.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Colonne droite - Team Leader & Members */}
          <div className="space-y-5">
            {/* Team Leader Section */}
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-5 border border-amber-200">
              <h3 className="text-sm font-semibold text-amber-800 mb-4 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-600" />
                Team Leader <span className="text-xs font-normal text-amber-600">(Optional)</span>
              </h3>
              
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search for a team leader..."
                  value={researcherSearchTerm}
                  onChange={(e) => setResearcherSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm bg-white"
                />
              </div>
              
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white max-h-48 overflow-y-auto">
                {filteredTeamLeaders.length === 0 ? (
                  <div className="p-6 text-center">
                    <UserX className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No available team leaders found</p>
                    <p className="text-xs text-gray-400 mt-1">Researchers must not be already a Team Leader</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    <button
                      onClick={() => setFormData({ ...formData, team_leader_id: '' })}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                        formData.team_leader_id === '' ? 'bg-amber-50 border-l-4 border-l-amber-500' : ''
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                        <X className="w-5 h-5 text-gray-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">No team leader</p>
                        <p className="text-xs text-gray-500">Team will have no assigned leader</p>
                      </div>
                      {formData.team_leader_id === '' && <Check className="w-5 h-5 text-amber-600" />}
                    </button>
                    
                    {filteredTeamLeaders.map(researcher => {
                      const isSelected = formData.team_leader_id === String(researcher.user_id);
                      return (
                        <button
                          key={researcher.user_id}
                          onClick={() => setFormData({ ...formData, team_leader_id: String(researcher.user_id) })}
                          className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                            isSelected ? 'bg-amber-50 border-l-4 border-l-amber-500' : ''
                          }`}
                        >
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center font-semibold text-sm">
                            {researcher.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{researcher.full_name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-gray-500">{researcher.email}</span>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                                H: {researcher.h_index}
                              </span>
                            </div>
                          </div>
                          {isSelected && <Check className="w-5 h-5 text-amber-600" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                <Crown className="w-3 h-3" />
                Team leader must be a researcher not already assigned as Team Leader
              </p>
            </div>
            
            {/* Team Members Section */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
              <h3 className="text-sm font-semibold text-green-800 mb-4 flex items-center gap-2">
                <Users className="w-4 h-4 text-green-600" />
                Team Members
              </h3>
              
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search researchers by name, email or field..."
                  value={researcherSearchTerm}
                  onChange={(e) => setResearcherSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm bg-white"
                />
              </div>
              
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white max-h-48 overflow-y-auto">
                {filteredResearchers.length === 0 ? (
                  <div className="p-6 text-center">
                    <UserX className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No available researchers found</p>
                    <p className="text-xs text-gray-400 mt-1">Researchers must not be Team Leaders</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {filteredResearchers.map(researcher => {
                      const isSelected = formData.member_ids.includes(researcher.user_id);
                      return (
                        <button
                          key={researcher.user_id}
                          onClick={() => toggleMemberSelection(researcher)}
                          className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                            isSelected ? 'bg-green-50 border-l-4 border-l-green-500' : ''
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                            isSelected ? 'bg-green-600 text-white' : 'bg-gradient-to-br from-green-500 to-emerald-600 text-white'
                          }`}>
                            {researcher.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-gray-900">{researcher.full_name}</p>
                              {isSelected && <Check className="w-5 h-5 text-green-600" />}
                            </div>
                            <p className="text-xs text-gray-500">{researcher.email}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                                <Star className="w-3 h-3 mr-0.5" />
                                H-Index: {researcher.h_index}
                              </span>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                                <BookOpen className="w-3 h-3 mr-0.5" />
                                {researcher.research_field}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              
              {selectedMembers.length > 0 && (
                <div className="mt-4 p-3 bg-white rounded-xl border border-green-200">
                  <p className="text-xs font-medium text-green-700 mb-2 flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    Selected Members ({selectedMembers.length})
                  </p>
                  <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                    {selectedMembers.map(member => (
                      <span key={member.user_id} className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">
                        {member.full_name}
                        <button
                          onClick={() => toggleMemberSelection(member)}
                          className="hover:text-green-900 ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Footer - Boutons fixes */}
      <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 bg-gray-50 flex-shrink-0">
        <button
          onClick={() => setIsCreateModalOpen(false)}
          className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium"
        >
          Cancel
        </button>
        <button
          onClick={handleCreateTeam}
          disabled={formLoading || !formData.name.trim() || !formData.laboratory_id}
          className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {formLoading ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Create Team
            </>
          )}
        </button>
      </div>
    </div>
  </div>
)}

      {/* Edit Team Modal - Version avec gestion des membres */}
{isEditModalOpen && selectedTeam && (
  <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
      {/* Header avec gradient */}
      <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Edit className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Edit Team</h2>
            <p className="text-white/80 text-sm">Update team information and manage members</p>
          </div>
        </div>
        <button
          onClick={() => setIsEditModalOpen(false)}
          className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      
      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto p-6">
        {formError && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">Error</p>
              <p className="text-sm text-red-700">{formError}</p>
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Colonne gauche - Informations de base */}
          <div className="space-y-5">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-amber-600" />
                Team Information
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Team Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all bg-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all resize-none bg-white"
                  />
                </div>
                
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-xs text-gray-600 flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    Laboratory: <span className="font-medium text-gray-800">{selectedTeam.laboratory}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Colonne droite - Team Leader & Members */}
          <div className="space-y-5">
            {/* Team Leader Section */}
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-5 border border-amber-200">
              <h3 className="text-sm font-semibold text-amber-800 mb-4 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-600" />
                Change Team Leader
              </h3>
              
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search for a new team leader..."
                  value={researcherSearchTerm}
                  onChange={(e) => setResearcherSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm bg-white"
                />
              </div>
              
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white max-h-48 overflow-y-auto">
                {filteredTeamLeaders.length === 0 ? (
                  <div className="p-6 text-center">
                    <UserX className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No available team leaders found</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    <button
                      onClick={() => setFormData({ ...formData, team_leader_id: '' })}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                        formData.team_leader_id === '' ? 'bg-amber-50 border-l-4 border-l-amber-500' : ''
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                        <X className="w-5 h-5 text-gray-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">No team leader</p>
                        <p className="text-xs text-gray-500">Remove current team leader</p>
                      </div>
                      {formData.team_leader_id === '' && <Check className="w-5 h-5 text-amber-600" />}
                    </button>
                    
                    {filteredTeamLeaders.map(researcher => {
                      const isSelected = formData.team_leader_id === String(researcher.user_id);
                      return (
                        <button
                          key={researcher.user_id}
                          onClick={() => setFormData({ ...formData, team_leader_id: String(researcher.user_id) })}
                          className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                            isSelected ? 'bg-amber-50 border-l-4 border-l-amber-500' : ''
                          }`}
                        >
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center font-semibold text-sm">
                            {researcher.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{researcher.full_name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-gray-500">{researcher.email}</span>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                                H: {researcher.h_index}
                              </span>
                            </div>
                          </div>
                          {isSelected && <Check className="w-5 h-5 text-amber-600" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              
              {selectedTeam.team_leader && (
                <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  Current leader: <span className="font-medium">{selectedTeam.team_leader}</span>
                </p>
              )}
            </div>
            
            {/* Team Members Section - Avec ajout de membres */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
              <h3 className="text-sm font-semibold text-green-800 mb-4 flex items-center gap-2">
                <Users className="w-4 h-4 text-green-600" />
                Team Members
              </h3>
              
              {/* Current Members List */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">Current Members</label>
                  <span className="text-xs text-gray-500">{selectedTeam.members_count} member(s)</span>
                </div>
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-white max-h-40 overflow-y-auto">
                  {loadingEditMembers ? (
                    <div className="p-4 text-center">
                      <Loader className="w-5 h-5 animate-spin text-amber-600 mx-auto" />
                    </div>
                  ) : editTeamMembers.length === 0 ? (
                    <div className="p-4 text-center">
                      <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">No members in this team</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {editTeamMembers.map((member: any) => {
                        const userId = member.user_id || member.id;
                        const fullName = member.full_name || `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username;
                        const isSelectedToRemove = selectedToRemove.includes(userId);
                        
                        return (
                          <div
                            key={userId}
                            className={`px-4 py-3 flex items-center justify-between transition-colors ${
                              isSelectedToRemove ? 'bg-red-50' : 'hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 text-white flex items-center justify-center text-xs font-medium">
                                {fullName?.charAt(0).toUpperCase() || '?'}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{fullName}</p>
                                <p className="text-xs text-gray-500">{member.email}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => toggleRemoveSelection(userId)}
                              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                                isSelectedToRemove
                                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                  : 'bg-red-100 text-red-700 hover:bg-red-200'
                              }`}
                            >
                              {isSelectedToRemove ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  Keep
                                </>
                              ) : (
                                <>
                                  <Trash2 className="w-3 h-3" />
                                  Remove
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                {selectedToRemove.length > 0 && (
                  <p className="text-xs text-red-600 mt-2">
                    {selectedToRemove.length} member(s) will be removed
                  </p>
                )}
              </div>
              
              {/* Add New Members Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">Add New Members</label>
                  <span className="text-xs text-gray-500">{availableMembersForEdit.length} available</span>
                </div>
                
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search researchers to add..."
                    value={editMemberSearchQuery}
                    onChange={(e) => setEditMemberSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm bg-white"
                  />
                </div>
                
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-white max-h-48 overflow-y-auto">
                  {loadingEditMembers ? (
                    <div className="p-4 text-center">
                      <Loader className="w-5 h-5 animate-spin text-green-600 mx-auto" />
                    </div>
                  ) : availableMembersForEditFiltered.length === 0 ? (
                    <div className="p-6 text-center">
                      <UserPlus className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">No researchers available to add</p>
                      <p className="text-xs text-gray-400 mt-1">All researchers are already in teams</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {availableMembersForEditFiltered.map((researcher: any) => {
                        const userId = researcher.user_id;
                        const isSelected = selectedToAdd.includes(userId);
                        const isInAnyTeam = allTeamMemberIds.has(userId);
                        
                        return (
                          <button
                            key={userId}
                            onClick={() => {
                              if (!isInAnyTeam) {
                                toggleAddSelection(userId);
                              }
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                              isSelected ? 'bg-green-50' : ''
                            } ${isInAnyTeam ? 'opacity-60 cursor-not-allowed' : ''}`}
                            disabled={isInAnyTeam}
                          >
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                              isSelected ? 'bg-green-600 text-white' : 'bg-gradient-to-br from-green-500 to-emerald-600 text-white'
                            }`}>
                              {researcher.full_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-gray-900">{researcher.full_name}</p>
                                {isSelected && <Check className="w-5 h-5 text-green-600" />}
                              </div>
                              <p className="text-xs text-gray-500">{researcher.email}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                                  <Star className="w-3 h-3 mr-0.5" />
                                  H: {researcher.h_index}
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                                  <BookOpen className="w-3 h-3 mr-0.5" />
                                  {researcher.research_field}
                                </span>
                                {isInAnyTeam && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                    Already in team
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                
                {selectedToAdd.length > 0 && (
                  <p className="text-xs text-green-600 mt-2">
                    {selectedToAdd.length} researcher(s) will be added
                  </p>
                )}
              </div>
              
              {/* Summary of changes */}
              {(selectedToRemove.length > 0 || selectedToAdd.length > 0) && (
                <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-200">
                  <p className="text-xs font-medium text-amber-800 mb-1">Pending changes:</p>
                  {selectedToRemove.length > 0 && (
                    <p className="text-xs text-amber-700">🗑️ Remove {selectedToRemove.length} member(s)</p>
                  )}
                  {selectedToAdd.length > 0 && (
                    <p className="text-xs text-green-700">➕ Add {selectedToAdd.length} new member(s)</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Footer - Boutons fixes */}
      <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 bg-gray-50 flex-shrink-0">
        <button
          onClick={() => {
            setIsEditModalOpen(false);
            setSelectedToAdd([]);
            setSelectedToRemove([]);
          }}
          className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium"
        >
          Cancel
        </button>
        <button
          onClick={handleUpdateTeamWithMembers}
          disabled={formLoading || !formData.name.trim()}
          className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl font-medium hover:from-amber-700 hover:to-orange-700 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {formLoading ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              Save Changes
              {(selectedToAdd.length > 0 || selectedToRemove.length > 0) && (
                <span className="ml-1 text-xs bg-white/20 px-1.5 py-0.5 rounded-full">
                  {selectedToAdd.length > 0 && `+${selectedToAdd.length}`}
                  {selectedToRemove.length > 0 && ` -${selectedToRemove.length}`}
                </span>
              )}
            </>
          )}
        </button>
      </div>
    </div>
  </div>
)}

      {/* Delete Team Modal */}
      {isDeleteModalOpen && selectedTeam && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Delete Team</h2>
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedTeam(null);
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
                  Delete "{selectedTeam.name}"?
                </h3>
                <p className="text-gray-500 text-sm mb-4">
                  This action cannot be undone. All members will be removed from this team.
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-800">
                    ⚠️ Warning: This will remove {selectedTeam.members_count} members from this team.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedTeam(null);
                  setFormError(null);
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteTeam}
                disabled={formLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm flex items-center gap-2 disabled:opacity-50"
              >
                {formLoading ? <Loader className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete Team
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Team Modal */}
      {isViewModalOpen && selectedTeam && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Team Details</h2>
              <button
                onClick={() => {
                  setIsViewModalOpen(false);
                  setSelectedTeam(null);
                }}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900">{selectedTeam.name}</h3>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="text-sm text-gray-500">Laboratory: {selectedTeam.laboratory}</span>
                    <span className="text-sm text-gray-500">Team Leader: {selectedTeam.team_leader || 'Not assigned'}</span>
                  </div>
                  {selectedTeam.description && (
                    <p className="text-sm text-gray-600 mt-2">{selectedTeam.description}</p>
                  )}
                </div>
                <button
                  onClick={() => {
                    setIsViewModalOpen(false);
                    openEditModal(selectedTeam);
                  }}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors flex items-center gap-1"
                >
                  <Edit className="w-3 h-3" />
                  Edit
                </button>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <Users className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedTeam.members_count}</p>
                  <p className="text-xs text-gray-500">Members</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <BookOpen className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedTeam.publications.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Publications</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <Star className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedTeam.citations.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Citations</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <Crown className="w-5 h-5 text-orange-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-gray-900">{selectedTeam.avg_h_index}</p>
                  <p className="text-xs text-gray-500">Avg H-Index</p>
                </div>
              </div>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => navigate(`/team/dashboard/${selectedTeam.id}`)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  Go to Team Dashboard →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};