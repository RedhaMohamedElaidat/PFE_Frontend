// pages/laboratory/ManageTeams.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '../../components/common/statcard';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  Users, 
  Award,
  Building2,
  Search,
  Edit,
  Trash2,
  UserPlus,
  X,
  CheckCircle,
  Loader,
  AlertCircle,
  ChevronDown,
  Eye,
  UserCog,
  BarChart3,
  Download,
  Filter,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Plus,
  FlaskConical
} from 'lucide-react';
import * as API from '../../services/api';
import axios from 'axios';

interface TeamData {
  ID: number;
  name: string;
  description: string;
  laboratory: number;
  laboratory_name: string;
  member_count: number;
  current_leader: {
    user_id: number;
    full_name: string;
    email: string;
  } | null;
  stats?: {
    total_pubs: number;
    total_citations: number;
    avg_h_index: number;
    publications_this_year?: number;
    growth_rate?: number;
  };
  created_at?: string;
  updated_at?: string;
  is_active?: boolean;
}

interface Laboratory {
  id: number;
  ID?: number;
  name: string;
  institution?: string;
  description?: string;
}

interface LabStats {
  total_teams: number;
  active_teams: number;
  total_members: number;
  avg_publications: number;
  total_citations: number;
  avg_h_index: number;
}

interface TeamMember {
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
  username: string;
  role: string;
  joined_at?: string;
  h_index?: number;
  publication_count?: number;
}
// Composant pour un membre d'équipe avec bouton de suppression
const MemberItem: React.FC<{
  member: any;
  selectedTeam: TeamData | null;
  onRemoveSuccess: (userId: number, fullName: string) => void;
}> = ({ member, selectedTeam, onRemoveSuccess }) => {
  const [removing, setRemoving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const userId = member.user_id || member.id;
  const fullName = member.full_name || `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username || member.email || 'Unknown';
  
  const handleRemoveMember = async () => {
    if (!selectedTeam) return;
    setRemoving(true);
    try {
      await API.removeTeamMember(selectedTeam.ID, userId);
      onRemoveSuccess(userId, fullName);
      setShowConfirm(false);
    } catch (err: any) {
      console.error('Failed to remove member:', err);
      if (err.response?.status === 403) {
        alert('Permission denied. You need admin rights to remove members.');
      } else {
        alert('Failed to remove member.');
      }
    } finally {
      setRemoving(false);
    }
  };
  
  if (showConfirm) {
    return (
      <div className="p-3 bg-red-50 flex items-center justify-between">
        <span className="text-sm text-red-700">Remove {fullName}?</span>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRemoveMember}
            disabled={removing}
            className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700 disabled:opacity-50"
          >
            {removing ? '...' : 'Yes'}
          </button>
          <button
            onClick={() => setShowConfirm(false)}
            className="px-3 py-1 border border-gray-300 rounded-lg text-xs hover:bg-gray-50"
          >
            No
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-gray-400 flex items-center justify-center text-white text-xs font-medium">
          {fullName.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900">{fullName}</p>
          <p className="text-xs text-gray-500">{member.email || member.username}</p>
        </div>
      </div>
      
      <button
        onClick={() => setShowConfirm(true)}
        className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 bg-white border border-red-200 text-red-600 hover:bg-red-50"
      >
        <Trash2 className="w-3 h-3" />
        Remove
      </button>
    </div>
  );
};
export const ManageTeams: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [teams, setTeams] = useState<TeamData[]>([]);
  const [labId, setLabId] = useState<number | null>(null);
  const [labName, setLabName] = useState<string>('');
  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [stats, setStats] = useState<LabStats>({
    total_teams: 0,
    active_teams: 0,
    total_members: 0,
    avg_publications: 0,
    total_citations: 0,
    avg_h_index: 0,
  });
  
  // États pour les filtres
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'members' | 'publications' | 'h_index'>('publications');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCreateLabModal, setShowCreateLabModal] = useState(false);
  const [showTeamDetailsModal, setShowTeamDetailsModal] = useState(false);
  const [showManageMembersModal, setShowManageMembersModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<TeamData | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [availableResearchers, setAvailableResearchers] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    is_active: true,
  });
  const [newLabData, setNewLabData] = useState({
    name: '',
    description: '',
    institution: '',
    website: '',
  });
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddTeamWithMembersModal, setShowAddTeamWithMembersModal] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);
  const [researcherSearchQuery, setResearcherSearchQuery] = useState('');
  const [loadingResearchers, setLoadingResearchers] = useState(false);
  // États pour l'édition des membres
const [editTeamMembers, setEditTeamMembers] = useState<TeamMember[]>([]);
const [availableForEdit, setAvailableForEdit] = useState<any[]>([]);
const [selectedToAdd, setSelectedToAdd] = useState<number[]>([]);
const [selectedToRemove, setSelectedToRemove] = useState<number[]>([]);
const [editMemberSearchQuery, setEditMemberSearchQuery] = useState('');
const [loadingEditMembers, setLoadingEditMembers] = useState(false);
  // Dans ManageTeams.tsx, ajoute cet état avec les autres états :
  useEffect(() => {
    fetchLaboratories();
  }, []);
 // Remplacer la fonction fetchAvailableResearchers existante par celle-ci :

// Remplacer la fonction fetchAvailableResearchers par celle-ci :
// Nouvel état pour les leaders disponibles
const [availableLeaders, setAvailableLeaders] = useState<any[]>([]);
const [selectedLeaderId, setSelectedLeaderId] = useState<number | null>(null);
const [leaderSearchQuery, setLeaderSearchQuery] = useState('');
const [loadingLeaders, setLoadingLeaders] = useState(false);
// Fonction pour charger les données d'édition d'une équipe
// Fonction pour charger les données d'édition d'une équipe
const loadTeamForEdit = async (team: TeamData) => {
  setSelectedTeam(team);
  setFormData({
    name: team.name,
    description: team.description || '',
    is_active: team.is_active !== false,
  });
  
  setLoadingEditMembers(true);
  try {
    const teamId = team.ID;
    
    // 1. Récupérer les membres actuels de l'équipe
    const membersRes = await API.getTeamMembers(teamId);
    let members: any[] = [];
    if (Array.isArray(membersRes.data)) {
      members = membersRes.data;
    } else if (membersRes.data?.results) {
      members = membersRes.data.results;
    }
    setEditTeamMembers(members);
    console.log('Current team members:', members);
    
    // 2. Récupérer les chercheurs disponibles (ceux qui ne sont dans AUCUNE équipe)
    // On va appeler fetchAvailableResearchers et utiliser son résultat
    await fetchAvailableResearchers();
    
    // 3. Récupérer les IDs des membres actuels pour les exclure des disponibles
    const memberIds = new Set<number>();
    members.forEach((m: any) => {
      const userId = m.user_id || m.id || m.user?.id;
      if (userId) memberIds.add(Number(userId));
    });
    
    // 4. Filtrer les chercheurs disponibles pour enlever les membres actuels
    // (car un chercheur peut être disponible mais déjà dans CETTE équipe)
    const availableForThisTeam = availableResearchers.filter((r: any) => {
      return !memberIds.has(r.userId);
    });
    
    setAvailableForEdit(availableForThisTeam);
    console.log('Available researchers for edit:', availableForThisTeam.length);
    
  } catch (err) {
    console.error('Error loading team for edit:', err);
  } finally {
    setLoadingEditMembers(false);
    setSelectedToAdd([]);
    setSelectedToRemove([]);
    setEditMemberSearchQuery('');
  }
};


// Filtrer les chercheurs disponibles pour l'édition
const filteredAvailableForEdit = availableForEdit.filter((r: any) => {
  if (!editMemberSearchQuery) return true;
  const query = editMemberSearchQuery.toLowerCase();
  const fullName = (r.fullName || '').toLowerCase();
  const email = (r.email || '').toLowerCase();
  return fullName.includes(query) || email.includes(query);
});

// Toggle sélection pour ajout
const toggleAddSelection = (userId: number) => {
  setSelectedToAdd(prev =>
    prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
  );
};

// Toggle sélection pour suppression
const toggleRemoveSelection = (userId: number) => {
  setSelectedToRemove(prev =>
    prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
  );
};

// Gérer la sauvegarde des modifications (équipe + membres)
// Gérer la sauvegarde des modifications (équipe + ajout de membres)
// Gérer la sauvegarde des modifications (équipe + ajout de membres)
const handleUpdateTeamWithMembers = async () => {
  if (!selectedTeam || !formData.name.trim()) return;
  
  setSaving(true);
  try {
    const teamId = selectedTeam.ID;
    
    // 1. Mettre à jour les infos de l'équipe - envoyer uniquement les champs modifiés
    const updateData: any = {};
    
    if (formData.name.trim() !== selectedTeam.name) {
      updateData.name = formData.name.trim();
    }
    if (formData.description.trim() !== (selectedTeam.description || '')) {
      updateData.description = formData.description.trim();
    }
    
    // Ne faire l'appel API que s'il y a des modifications
    if (Object.keys(updateData).length > 0) {
      console.log('Updating team with:', updateData);
      await API.updateTeam(teamId, updateData);
    }
    
    // 2. Ajouter les membres sélectionnés
    let addedCount = 0;
    for (const userId of selectedToAdd) {
      try {
        console.log(`Adding member ${userId} to team ${teamId}...`);
        await API.addTeamMember(teamId, userId);
        addedCount++;
      } catch (err: any) {
        console.error(`❌ Failed to add member ${userId}:`, err);
        if (err.response?.status === 400) {
          console.error('Bad request details:', err.response?.data);
        }
      }
    }
    
    // 3. Message de succès
    let message = `Team updated`;
    if (Object.keys(updateData).length > 0) message = `Team "${formData.name}" updated`;
    if (addedCount > 0) message += `, ${addedCount} member(s) added`;
    setSuccessMessage(message);
    
    setShowEditModal(false);
    setSelectedTeam(null);
    setSelectedToAdd([]);
    
    if (labId) await fetchTeams(labId);
    
    setTimeout(() => setSuccessMessage(null), 3000);
    
  } catch (err: any) {
    console.error('Error updating team:', err);
    console.error('Error response:', err.response?.data);
    alert(err.response?.data?.error || err.response?.data?.detail || 'Failed to update team');
  } finally {
    setSaving(false);
  }
};
// Fonction pour récupérer les chercheurs disponibles pour être Team Leader
// Fonction pour récupérer les chercheurs disponibles pour être Team Leader
const fetchAvailableLeaders = async () => {
  setLoadingLeaders(true);
  try {
    console.log('=== FETCHING AVAILABLE TEAM LEADERS ===');
    
    // 1. Récupérer tous les chercheurs
    const researchersRes = await API.getAllResearchers();
    let allResearchers: any[] = [];
    
    if (Array.isArray(researchersRes.data)) {
      allResearchers = researchersRes.data;
    } else if (researchersRes.data?.results) {
      allResearchers = researchersRes.data.results;
    }
    
    console.log('All researchers for leaders:', allResearchers.length);
    
    // 2. Récupérer les équipes du laboratoire pour trouver les leaders existants
    let labTeams: any[] = [];
    const currentLabId = labId;
    
    if (currentLabId) {
      try {
        const teamsRes = await API.getLaboratoryTeams(currentLabId);
        if (Array.isArray(teamsRes.data)) {
          labTeams = teamsRes.data;
        } else if (teamsRes.data?.results) {
          labTeams = teamsRes.data.results;
        }
      } catch (err) {
        console.warn('Could not fetch lab teams, using teams from state');
        labTeams = teams;
      }
    } else {
      labTeams = teams;
    }
    
    console.log('Teams to check for leaders:', labTeams.length);
    
    // 3. Collecter les IDs des utilisateurs qui sont déjà Team Leaders
    const leaderUserIds = new Set<number>();
    
    for (const team of labTeams) {
      const teamId = team.ID || team.id;
      try {
        const leaderRes = await API.getTeamLeader(teamId);
        console.log(`Team ${teamId} (${team.name}) leader response:`, leaderRes.data);
        
        // Extraire l'ID du leader de la réponse
        const leaderId = leaderRes.data?.id || leaderRes.data?.user_id || leaderRes.data?.user?.id;
        
        if (leaderId && !leaderRes.data?.error) {
          leaderUserIds.add(Number(leaderId));
          console.log(`  - Team ${team.name} has leader ID: ${leaderId}`);
        }
      } catch (err) {
        // Pas de leader pour cette équipe ou erreur
        console.log(`  - Team ${team.name} has no leader or error`);
      }
    }
    
    console.log('Existing leader User IDs:', Array.from(leaderUserIds));
    
    // 4. Filtrer les chercheurs qui ne sont PAS déjà Team Leaders
    const availableLeadersList: any[] = [];
    
    allResearchers.forEach((r: any) => {
      // Chercher l'ID utilisateur dans différents champs possibles
      const userId = r.user_id || r.user?.id || r.user?.user_id || r.id;
      const firstName = r.first_name || r.user?.first_name || '';
      const lastName = r.last_name || r.user?.last_name || '';
      const email = r.email || r.user?.email || '';
      const username = r.username || r.user?.username || '';
      
      const isAlreadyLeader = userId ? leaderUserIds.has(Number(userId)) : true; // Si pas d'ID, considérer comme déjà leader
      
      if (!isAlreadyLeader && userId) {
        availableLeadersList.push({
          ...r,
          userId: userId,
          first_name: firstName,
          last_name: lastName,
          email: email,
          username: username,
          fullName: `${firstName} ${lastName}`.trim() || username || email || 'Unknown',
          isAlreadyLeader: false
        });
        console.log(`✅ Available leader: ${firstName} ${lastName} (ID: ${userId})`);
      } else {
        console.log(`❌ Already leader or no ID: ${firstName} ${lastName} (ID: ${userId})`);
      }
    });
    
    console.log(`========================================`);
    console.log(`Total researchers: ${allResearchers.length}`);
    console.log(`Available leaders: ${availableLeadersList.length}`);
    console.log(`Already leaders: ${leaderUserIds.size}`);
    console.log(`========================================`);
    
    setAvailableLeaders(availableLeadersList);
    
  } catch (err) {
    console.error('Error fetching available leaders:', err);
    setAvailableLeaders([]);
  } finally {
    setLoadingLeaders(false);
  }
};

// Filtrer les leaders disponibles par recherche
const filteredAvailableLeaders = availableLeaders.filter((leader: any) => {
  if (!leaderSearchQuery) return true;
  
  const query = leaderSearchQuery.toLowerCase();
  const fullName = (leader.fullName || '').toLowerCase();
  const email = (leader.email || '').toLowerCase();
  
  return fullName.includes(query) || email.includes(query);
});

// Modifier openAddTeamWithMembersModal pour aussi charger les leaders
const openAddTeamWithMembersModal = () => {
  setFormData({ name: '', description: '', is_active: true });
  setSelectedMembers([]);
  setSelectedLeaderId(null);
  setResearcherSearchQuery('');
  setLeaderSearchQuery('');
  fetchAvailableResearchers();
  fetchAvailableLeaders(); // Charger les leaders disponibles
  setShowAddTeamWithMembersModal(true);
};

// Modifier handleCreateTeamWithMembers pour assigner le leader
const handleCreateTeamWithMembers = async () => {
  if (!formData.name.trim()) return;
  
  setSaving(true);
  try {
    console.log('========================================');
    console.log('🚀 CREATING TEAM WITH MEMBERS AND LEADER');
    console.log('========================================');
    console.log('Selected leader ID:', selectedLeaderId);
    
    // 1. Créer l'équipe
    const teamPayload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      laboratory: labId || undefined,
    };
    
    const teamResponse = await API.createTeam(teamPayload);
    
    // Extraire l'ID de l'équipe
    let teamId = teamResponse.data.ID || teamResponse.data.id || teamResponse.data.pk;
    
    if (!teamId) {
      const teamsRes = await API.getLaboratoryTeams(labId!);
      const teams = Array.isArray(teamsRes.data) ? teamsRes.data : teamsRes.data?.results || [];
      const newTeam = teams.find((t: any) => t.name === formData.name.trim());
      if (newTeam) {
        teamId = newTeam.ID || newTeam.id;
      }
    }
    
    console.log('📌 Team ID:', teamId);
    
    if (!teamId) {
      throw new Error('Could not extract team ID');
    }
    
    // 2. Assigner le Team Leader si sélectionné
    if (selectedLeaderId) {
      try {
        console.log(`Assigning leader ${selectedLeaderId} to team ${teamId}...`);
        
        // Utiliser l'URL complète du backend (port 8000)
        const leaderPayload = {
          user_id: selectedLeaderId,
        };
        
        // Utiliser axios directement avec l'URL complète
        // ou utiliser API si tu as une méthode dédiée
        const response = await axios.post(`http://localhost:8000/api/teams/${teamId}/set_leader/`, leaderPayload, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json',
          }
        });
        
        console.log('✅ Leader assigned successfully:', response.data);
        
      } catch (err: any) {
        console.error('❌ Failed to assign leader:', err.response?.status, err.response?.data);
        console.warn('⚠️ Team created but leader assignment failed');
      }
    }
    
    // 3. Ajouter les membres
    if (selectedMembers.length > 0) {
      let addedCount = 0;
      
      for (const userId of selectedMembers) {
        try {
          // Ne pas ajouter le leader comme membre (il est déjà leader)
          if (userId === selectedLeaderId) {
            console.log(`Skipping leader ${userId} from members list`);
            continue;
          }
          
          console.log(`Adding member ${userId} to team ${teamId}...`);
          await API.addTeamMember(teamId, userId);
          addedCount++;
        } catch (err: any) {
          console.error(`❌ Failed to add member ${userId}:`, err.response?.status);
        }
      }
      
      setSuccessMessage(`Team created with ${selectedLeaderId ? 'leader and ' : ''}${addedCount} member(s)`);
    } else {
      setSuccessMessage(`Team "${formData.name}" created successfully${selectedLeaderId ? ' with leader' : ''}`);
    }
    
    setShowAddTeamWithMembersModal(false);
    setFormData({ name: '', description: '', is_active: true });
    setSelectedMembers([]);
    setSelectedLeaderId(null);
    
    if (labId) await fetchTeams(labId);
    
    setTimeout(() => setSuccessMessage(null), 3000);
    
  } catch (err: any) {
    console.error('Error:', err);
    alert('Failed to create team: ' + (err.response?.data?.error || err.message));
  } finally {
    setSaving(false);
  }
};
const fetchAvailableResearchers = async () => {
  setLoadingResearchers(true);
  try {
    console.log('=== FETCHING AVAILABLE RESEARCHERS ===');
    console.log('Current labId:', labId);
    
    // 1. Récupérer tous les chercheurs
    const researchersRes = await API.getAllResearchers();
    let allResearchers: any[] = [];
    
    if (Array.isArray(researchersRes.data)) {
      allResearchers = researchersRes.data;
    } else if (researchersRes.data?.results) {
      allResearchers = researchersRes.data.results;
    }
    
    console.log('All researchers:', allResearchers.length);
    
    // 2. Récupérer les équipes du laboratoire actuel
    let labTeams: any[] = [];
    const currentLabId = labId;
    
    if (currentLabId) {
      try {
        const teamsRes = await API.getLaboratoryTeams(currentLabId);
        if (Array.isArray(teamsRes.data)) {
          labTeams = teamsRes.data;
        } else if (teamsRes.data?.results) {
          labTeams = teamsRes.data.results;
        }
      } catch (err) {
        console.warn('Could not fetch lab teams, using teams from state');
        labTeams = teams;
      }
    } else {
      labTeams = teams;
    }
    
    console.log('Teams to check:', labTeams.length);
    
    // 3. Collecter les IDs ET les emails des membres
    const memberUserIds = new Set<number>();
    const memberEmails = new Set<string>();
    
    for (const team of labTeams) {
      const teamId = team.ID || team.id;
      try {
        const membersRes = await API.getTeamMembers(teamId);
        let members: any[] = [];
        
        if (Array.isArray(membersRes.data)) {
          members = membersRes.data;
        } else if (membersRes.data?.results) {
          members = membersRes.data.results;
        }
        
        console.log(`Team ${teamId} (${team.name}) has ${members.length} members`);
        
        members.forEach((m: any) => {
          // Ajouter l'ID
          const userId = m.user_id || m.id || m.user?.id || m.user?.user_id;
          if (userId) {
            memberUserIds.add(Number(userId));
          }
          
          // Ajouter l'email (plus fiable)
          const email = m.email || m.user?.email || '';
          if (email) {
            memberEmails.add(email.toLowerCase());
          }
        });
        
        // Afficher le premier membre pour déboguer
        if (members.length > 0) {
          console.log(`  First member structure:`, JSON.stringify(members[0], null, 2));
        }
      } catch (err) {
        console.warn(`Could not fetch members for team ${teamId}:`, err);
      }
    }
    
    console.log('Member User IDs:', Array.from(memberUserIds));
    console.log('Member Emails:', Array.from(memberEmails));
    
    // Afficher le premier chercheur pour déboguer
    if (allResearchers.length > 0) {
      console.log('First researcher structure:', JSON.stringify(allResearchers[0], null, 2));
    }
    
    // 4. Filtrer les chercheurs
    const availableList: any[] = [];
    
    allResearchers.forEach((r: any, index: number) => {
      // Extraire les infos
      const firstName = r.first_name || r.user?.first_name || '';
      const lastName = r.last_name || r.user?.last_name || '';
      const email = (r.email || r.user?.email || '').toLowerCase();
      const username = r.username || r.user?.username || '';
      
      // Chercher l'ID du chercheur
      const researcherUserId = r.user_id || r.user?.id || r.user?.user_id || r.id;
      
      // Vérifier si le chercheur est dans une équipe (par ID OU par email)
      const isInTeamById = researcherUserId ? memberUserIds.has(Number(researcherUserId)) : false;
      const isInTeamByEmail = email ? memberEmails.has(email) : false;
      const isInTeam = isInTeamById || isInTeamByEmail;
      
      const displayName = `${firstName} ${lastName}`.trim() || username || email || `Researcher ${index + 1}`;
      
      const researcher = {
        ...r,
        userId: researcherUserId || index,
        first_name: firstName,
        last_name: lastName,
        email: email,
        username: username,
        fullName: displayName,
        isInTeam: isInTeam
      };
      
      if (!isInTeam) {
        availableList.push(researcher);
      }
      
      console.log(`${isInTeam ? '❌' : '✅'} ${displayName} - ID: ${researcherUserId}, Email: ${email} - In team: ${isInTeam}`);
    });
    
    console.log(`========================================`);
    console.log(`Total researchers: ${allResearchers.length}`);
    console.log(`Available: ${availableList.length}`);
    console.log(`Already in teams: ${allResearchers.length - availableList.length}`);
    console.log(`========================================`);
    
    setAvailableResearchers(availableList);
    
  } catch (err) {
    console.error('Error:', err);
    setAvailableResearchers([]);
  } finally {
    setLoadingResearchers(false);
  }
};




  // Toggle sélection d'un membre
  const toggleMemberSelection = (userId: number) => {
    setSelectedMembers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  // Filtrer les chercheurs disponibles par recherche
  // Filtrer les chercheurs disponibles par recherche
const filteredAvailableResearchers = availableResearchers.filter((r: any) => {
  if (!researcherSearchQuery) return true;
  
  const query = researcherSearchQuery.toLowerCase();
  const fullName = (r.fullName || '').toLowerCase();
  const email = (r.email || '').toLowerCase();
  const username = (r.username || '').toLowerCase();
  
  return fullName.includes(query) || email.includes(query) || username.includes(query);
});

  const fetchLaboratories = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('=== FETCHING LABORATORIES ===');
      
      // Récupérer d'abord les infos de l'utilisateur
      let userData: any = null;
      let userLabId: number | null = null;
      
      // 1. Essayer de récupérer depuis localStorage (le plus fiable car stocké lors du login)
      const storedLabId = localStorage.getItem('labId');
      const userStr = localStorage.getItem('user');
      
      if (storedLabId && storedLabId !== 'null' && storedLabId !== 'undefined') {
        userLabId = parseInt(storedLabId, 10);
        console.log('Lab ID from localStorage (labId):', userLabId);
      }
      
      // 2. Si pas trouvé, chercher dans l'objet user du localStorage
      if (!userLabId && userStr) {
        try {
          const user = JSON.parse(userStr);
          console.log('User from localStorage:', user);
          
          userLabId = user.lab_id 
            || user.laboratory_id 
            || user.laboratory
            || user.labId
            || user.lab;
          
          if (userLabId) {
            userLabId = typeof userLabId === 'number' ? userLabId : parseInt(userLabId, 10);
            console.log('Lab ID from localStorage (user object):', userLabId);
            // Stocker pour usage futur
            localStorage.setItem('labId', String(userLabId));
          }
        } catch (e) {
          console.error('Failed to parse user from localStorage');
        }
      }
      
      // 3. Si toujours pas trouvé, essayer l'API
      if (!userLabId) {
        try {
          // Essayer d'abord l'endpoint lab-manager-check
          const checkResponse = await axios('/users/lab-manager-check/');
          const checkData = checkResponse.data;
          console.log('Lab manager check response:', checkData);
          
          if (checkData.lab_id) {
            userLabId = checkData.lab_id;
            console.log('Lab ID from lab-manager-check:', userLabId);
            localStorage.setItem('labId', String(userLabId));
          }
        } catch (err) {
          console.warn('lab-manager-check failed, trying current user');
          
          try {
            const userRes = await API.getCurrentUser();
            userData = userRes.data;
            console.log('Current user data:', userData);
            
            userLabId = userData.laboratory_id 
              || userData.lab_id 
              || userData.laboratory 
              || userData.laboratory?.id
              || userData.lab?.id
              || userData.researcher_profile?.laboratory_id
              || userData.researcher?.laboratory_id
              || null;
            
            if (userLabId) {
              console.log('Lab ID from current user:', userLabId);
              localStorage.setItem('labId', String(userLabId));
            }
          } catch (err2) {
            console.warn('Could not get user data from API:', err2);
          }
        }
      }
      
      console.log('Final userLabId:', userLabId);
      
      // Récupérer tous les laboratoires (juste pour la liste, optionnel)
      let allLabs: Laboratory[] = [];
      
      try {
        const labsRes = await API.getLaboratories();
        console.log('Laboratories response:', labsRes.data);
        
        if (Array.isArray(labsRes.data)) {
          allLabs = labsRes.data;
        } else if (labsRes.data?.results && Array.isArray(labsRes.data.results)) {
          allLabs = labsRes.data.results;
        }
      } catch (err) {
        console.warn('Could not fetch laboratories list');
      }
      
      setLabs(allLabs);
      
      // Si l'utilisateur a un ID de labo, l'utiliser directement
      if (userLabId !== null && !isNaN(userLabId)) {
        console.log('Using lab ID:', userLabId);
        setLabId(userLabId);
        
        // Essayer de récupérer le nom du labo
        let labName = 'My Laboratory';
        
        // Chercher dans la liste des labos
        const userLab = allLabs.find(lab => {
          const labId = lab.id || lab.ID;
          return labId === userLabId;
        });
        
        if (userLab) {
          labName = userLab.name || 'My Laboratory';
          console.log('Found lab name from list:', labName);
        } else {
          // Chercher dans le localStorage user
          if (userStr) {
            try {
              const user = JSON.parse(userStr);
              if (user.lab_name) {
                labName = user.lab_name;
              }
            } catch (e) {}
          }
        }
        
        setLabName(labName);
        await fetchTeams(userLabId);
        return;
      }
      
      // Si on arrive ici, aucun labo trouvé pour l'utilisateur
      console.log('No lab ID found for user');
      
      // Vérifier si l'utilisateur est lab manager
      const isLabManager = userData?.is_lab_manager 
        || userData?.is_lab_leader 
        || userData?.role === 'lab_manager';
      
      if (isLabManager) {
        console.log('User is lab manager but has no lab - showing create option');
        setLabId(null);
        setLoading(false);
        return;
      }
      
      // Si des labos existent mais pas d'association, prendre le premier
      if (allLabs.length > 0) {
        const firstLab = allLabs[0];
        const firstLabId = firstLab.id || firstLab.ID;
        
        if (firstLabId) {
          console.log('Using first available lab (fallback):', firstLab);
          setLabId(firstLabId);
          setLabName(firstLab.name || 'Laboratory');
          await fetchTeams(firstLabId);
          return;
        }
      }
      
      // Aucun labo trouvé du tout
      console.log('No laboratories found at all');
      setLabId(null);
      setLoading(false);
      
    } catch (err: any) {
      console.error('Error in fetchLaboratories:', err);
      setError('Unable to load laboratories. You may need to create one first.');
      setLoading(false);
    }
  };

  const handleCreateLaboratory = async () => {
    if (!newLabData.name.trim()) return;
    
    setSaving(true);
    try {
      const response = await axios.post('/api/laboratories/', {
        name: newLabData.name.trim(),
        description: newLabData.description.trim(),
        institution: newLabData.institution.trim(),
        website: newLabData.website.trim(),
      });
      
      const newLab = response.data;
      setSuccessMessage(`Laboratory "${newLab.name}" created successfully`);
      setShowCreateLabModal(false);
      setNewLabData({ name: '', description: '', institution: '', website: '' });
      
      // Rafraîchir la liste des laboratoires
      await fetchLaboratories();
      
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Error creating laboratory:', err);
      alert(err.response?.data?.error || 'Failed to create laboratory');
    } finally {
      setSaving(false);
    }
  };

  const fetchTeams = async (selectedLabId: number) => {
    console.log('=== FETCHING TEAMS FOR LAB:', selectedLabId);
    setLoading(true);
    
    try {
      // Récupérer les détails du labo
      let labName = 'Laboratory';
      try {
        const labRes = await API.getLaboratory(selectedLabId);
        labName = labRes.data.name || 'Laboratory';
        setLabName(labName);
      } catch (err) {
        console.warn('Could not fetch lab details, using fallback');
        // Fallback: utiliser le nom stocké ou 'My Laboratory'
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            labName = user.lab_name || 'My Laboratory';
            setLabName(labName);
          } catch (e) {}
        }
      }
      
      // Utiliser l'endpoint direct pour les équipes du laboratoire
      let labTeams: any[] = [];
      
      // Essayer d'abord l'endpoint getLaboratoryTeams
      try {
        const teamsRes = await API.getLaboratoryTeams(selectedLabId);
        console.log('getLaboratoryTeams response:', teamsRes.data);
        
        if (Array.isArray(teamsRes.data)) {
          labTeams = teamsRes.data;
        } else if (teamsRes.data?.results) {
          labTeams = teamsRes.data.results;
        } else if (teamsRes.data?.teams) {
          labTeams = teamsRes.data.teams;
        }
      } catch (err) {
        console.warn('getLaboratoryTeams failed, trying alternative endpoints');
        
        // Essayer l'endpoint direct avec axios
        try {
          const directRes = await axios.get(`/api/laboratories/${selectedLabId}/teams/`);
          if (Array.isArray(directRes.data)) {
            labTeams = directRes.data;
          } else if (directRes.data?.results) {
            labTeams = directRes.data.results;
          }
        } catch (err2) {
          console.warn('Direct teams endpoint failed, falling back to filtering all teams');
          
          // Fallback : récupérer toutes les équipes et filtrer
          try {
            const allTeamsRes = await API.getTeams();
            let allTeams: any[] = [];
            
            if (Array.isArray(allTeamsRes.data)) {
              allTeams = allTeamsRes.data;
            } else if (allTeamsRes.data?.results) {
              allTeams = allTeamsRes.data.results;
            }
            
            console.log('All teams:', allTeams.length);
            
            labTeams = allTeams.filter((t: any) => {
              const teamLabId = t.laboratory || t.laboratory_id;
              console.log(`Team ${t.name} has lab:`, teamLabId, 'comparing with:', selectedLabId);
              return teamLabId === selectedLabId;
            });
            
            console.log('Filtered teams:', labTeams.length);
          } catch (err3) {
            console.error('All team fetch methods failed:', err3);
          }
        }
      }
      
      console.log(`Teams in lab ${selectedLabId}:`, labTeams.length);
      console.log('Lab teams data:', labTeams);
      
      if (labTeams.length === 0) {
        setTeams([]);
        setStats({
          total_teams: 0,
          active_teams: 0,
          total_members: 0,
          avg_publications: 0,
          total_citations: 0,
          avg_h_index: 0,
        });
        setLoading(false);
        return;
      }
      
      // Enrichir les équipes avec stats et leader
      const teamsWithStats: TeamData[] = await Promise.all(
        labTeams.map(async (team: any): Promise<TeamData> => {
          const teamId = team.ID || team.id;
          
          try {
            const [statsRes, leaderRes] = await Promise.all([
              API.getTeamStats(teamId).catch(() => ({ data: {} })),
              API.getTeamLeader(teamId).catch(() => ({ data: null }))
            ]);
            
            return {
              ...team,
              ID: teamId,
              laboratory: team.laboratory || team.laboratory_id || selectedLabId,
              laboratory_name: labName,
              current_leader: leaderRes.data,
              stats: {
                total_pubs: statsRes.data?.total_publications || statsRes.data?.total_pubs || 0,
                total_citations: statsRes.data?.total_citations || 0,
                avg_h_index: statsRes.data?.avg_h_index || 0,
              },
              member_count: team.member_count || 0,
              is_active: team.is_active !== false,
            };
          } catch (err) {
            console.warn(`Failed to fetch stats/leader for team ${teamId}:`, err);
            return {
              ...team,
              ID: teamId,
              laboratory: team.laboratory || team.laboratory_id || selectedLabId,
              laboratory_name: labName,
              current_leader: null,
              stats: { total_pubs: 0, total_citations: 0, avg_h_index: 0 },
              member_count: team.member_count || 0,
              is_active: team.is_active !== false,
            };
          }
        })
      );
      
      setTeams(teamsWithStats);
      
      // Calculer les stats
      const activeTeams = teamsWithStats.filter(t => t.is_active !== false);
      const totalMembers = teamsWithStats.reduce((sum, t) => sum + (t.member_count || 0), 0);
      const totalPubs = teamsWithStats.reduce((sum, t) => sum + (t.stats?.total_pubs || 0), 0);
      const totalCitations = teamsWithStats.reduce((sum, t) => sum + (t.stats?.total_citations || 0), 0);
      const avgHIndex = teamsWithStats.length > 0 
        ? teamsWithStats.reduce((sum, t) => sum + (t.stats?.avg_h_index || 0), 0) / teamsWithStats.length 
        : 0;
      
      setStats({
        total_teams: teamsWithStats.length,
        active_teams: activeTeams.length,
        total_members: totalMembers,
        avg_publications: teamsWithStats.length > 0 ? totalPubs / teamsWithStats.length : 0,
        total_citations: totalCitations,
        avg_h_index: avgHIndex,
      });
      
    } catch (err: any) {
      console.error('Error fetching teams:', err);
      setError('Failed to load teams data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async () => {
    if (!formData.name.trim()) return;
    
    setSaving(true);
    try {
      const response = await API.createTeam({
        name: formData.name.trim(),
        description: formData.description.trim(),
        laboratory: labId || undefined,
      });
      
      setSuccessMessage(`Team "${formData.name}" created successfully`);
      setShowAddModal(false);
      setFormData({ name: '', description: '', is_active: true });
      if (labId) await fetchTeams(labId);
      
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Error creating team:', err);
      alert(err.response?.data?.error || 'Failed to create team');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateTeam = async () => {
    if (!selectedTeam || !formData.name.trim()) return;
    
    setSaving(true);
    try {
      await API.updateTeam(selectedTeam.ID, {
        name: formData.name.trim(),
        description: formData.description.trim(),
      });
      
      setSuccessMessage(`Team "${formData.name}" updated successfully`);
      setShowEditModal(false);
      setSelectedTeam(null);
      if (labId) await fetchTeams(labId);
      
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Error updating team:', err);
      alert(err.response?.data?.error || 'Failed to update team');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!selectedTeam) return;
    
    setSaving(true);
    try {
      await API.deleteTeam(selectedTeam.ID);
      
      setSuccessMessage(`Team "${selectedTeam.name}" deleted successfully`);
      setShowDeleteModal(false);
      setSelectedTeam(null);
      if (labId) await fetchTeams(labId);
      
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Error deleting team:', err);
      alert(err.response?.data?.error || 'Failed to delete team');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (team: TeamData) => {
    setSelectedTeam(team);
    setFormData({
      name: team.name,
      description: team.description || '',
      is_active: team.is_active !== false,
    });
    setShowEditModal(true);
    loadTeamForEdit(team);
  setShowEditModal(true);
  };

  const openDeleteModal = (team: TeamData) => {
    setSelectedTeam(team);
    setShowDeleteModal(true);
  };

  const openTeamDetails = (team: TeamData) => {
    setSelectedTeam(team);
    setShowTeamDetailsModal(true);
  };

  const getTeamGradient = (index: number): string => {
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

  const getTeamInitial = (name: string): string => {
    return name.charAt(0).toUpperCase();
  };

  // Filtrage et tri des équipes
  const filteredAndSortedTeams = teams
    .filter(team => {
      if (filterStatus === 'active' && !team.is_active) return false;
      if (filterStatus === 'inactive' && team.is_active !== false) return false;
      
      if (!searchQuery) return true;
      
      const query = searchQuery.toLowerCase();
      return (
        team.name.toLowerCase().includes(query) ||
        (team.current_leader?.full_name || '').toLowerCase().includes(query) ||
        (team.description || '').toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'members':
          comparison = (a.member_count || 0) - (b.member_count || 0);
          break;
        case 'publications':
          comparison = (a.stats?.total_pubs || 0) - (b.stats?.total_pubs || 0);
          break;
        case 'h_index':
          comparison = (a.stats?.avg_h_index || 0) - (b.stats?.avg_h_index || 0);
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const handleExportPDF = async () => {
  try {
    // Créer un nouveau document PDF en mode paysage pour plus d'espace
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // ========== PAGE DE GARDE ==========
    doc.setFontSize(24);
    doc.setTextColor(40, 40, 40);
    doc.text('Laboratory Teams Report', pageWidth / 2, 40, { align: 'center' });
    
    doc.setFontSize(16);
    doc.setTextColor(80, 80, 80);
    doc.text(labName, pageWidth / 2, 55, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`, pageWidth / 2, 70, { align: 'center' });
    
    // Statistiques globales sur la page de garde
    doc.setFontSize(14);
    doc.setTextColor(60, 60, 60);
    doc.text('Overview Statistics', pageWidth / 2, 95, { align: 'center' });
    
    const overviewData = [
      ['Total Teams', stats.total_teams.toString()],
      ['Active Teams', stats.active_teams.toString()],
      ['Total Members', stats.total_members.toString()],
      ['Total Publications', Math.round(stats.avg_publications * stats.total_teams).toString()],
      ['Total Citations', stats.total_citations.toString()],
      ['Average H-Index', stats.avg_h_index.toFixed(1)],
    ];
    
    autoTable(doc, {
      startY: 105,
      head: [['Metric', 'Value']],
      body: overviewData,
      theme: 'grid',
      headStyles: {
        fillColor: [22, 163, 74],
        textColor: 255,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 11,
        cellPadding: 5,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 80 },
        1: { halign: 'center', cellWidth: 60 },
      },
      margin: { left: pageWidth / 2 - 70 },
    });
    
    // ========== PAGE POUR CHAQUE ÉQUIPE ==========
    for (let i = 0; i < filteredAndSortedTeams.length; i++) {
      const team = filteredAndSortedTeams[i];
      
      // Ajouter une nouvelle page pour chaque équipe
      doc.addPage();
      
      // En-tête de l'équipe
      doc.setFontSize(20);
      doc.setTextColor(22, 163, 74);
      doc.text(`Team: ${team.name}`, 15, 25);
      
      // Badge de statut
      doc.setFontSize(11);
      doc.setTextColor(team.is_active !== false ? 22 : 100, team.is_active !== false ? 163 : 100, team.is_active !== false ? 74 : 100);
      doc.text(`Status: ${team.is_active !== false ? 'ACTIVE' : 'INACTIVE'}`, 15, 35);
      
      // Description
      if (team.description) {
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        const descLines = doc.splitTextToSize(team.description, pageWidth - 30);
        doc.text(descLines, 15, 48);
      }
      
      const descOffset = team.description ? (doc.splitTextToSize(team.description, pageWidth - 30).length * 5) : 0;
      const statsStartY = 55 + descOffset;
      
      // Statistiques de l'équipe
      doc.setFontSize(14);
      doc.setTextColor(60, 60, 60);
      doc.text('Team Statistics', 15, statsStartY);
      
      const teamStatsData = [
        ['Leader', team.current_leader?.full_name || 'Not assigned'],
        ['Leader Email', team.current_leader?.email || '—'],
        ['Total Members', (team.member_count || 0).toString()],
        ['Publications', (team.stats?.total_pubs || 0).toString()],
        ['Citations', (team.stats?.total_citations || 0).toString()],
        ['H-Index', (team.stats?.avg_h_index || 0).toFixed(1)],
      ];
      
      autoTable(doc, {
        startY: statsStartY + 8,
        head: [['Metric', 'Value']],
        body: teamStatsData,
        theme: 'striped',
        headStyles: {
          fillColor: [59, 130, 246],
          textColor: 255,
          fontStyle: 'bold',
        },
        styles: {
          fontSize: 10,
          cellPadding: 4,
        },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 60 },
          1: { cellWidth: 120 },
        },
        margin: { left: 15 },
      });
      
      // Récupérer et afficher les membres de l'équipe
      try {
        const membersRes = await API.getTeamMembers(team.ID);
        let members: any[] = [];
        if (Array.isArray(membersRes.data)) {
          members = membersRes.data;
        } else if (membersRes.data?.results) {
          members = membersRes.data.results;
        }
        
        if (members.length > 0) {
          // Calculer la position Y après le tableau des stats
          const finalY = (doc as any).lastAutoTable?.finalY || statsStartY + 80;
          
          doc.setFontSize(14);
          doc.setTextColor(60, 60, 60);
          doc.text('Team Members', 15, finalY + 15);
          
          const membersData = members.map((m: any) => [
            `${m.first_name || ''} ${m.last_name || ''}`.trim() || m.username || 'Unknown',
            m.email || '—',
            m.role || 'Member',
            m.h_index?.toString() || '—',
          ]);
          
          autoTable(doc, {
            startY: finalY + 20,
            head: [['Name', 'Email', 'Role', 'H-Index']],
            body: membersData,
            theme: 'striped',
            headStyles: {
              fillColor: [168, 85, 247],
              textColor: 255,
              fontStyle: 'bold',
            },
            styles: {
              fontSize: 9,
              cellPadding: 3,
            },
            columnStyles: {
              0: { cellWidth: 60 },
              1: { cellWidth: 80 },
              2: { cellWidth: 40 },
              3: { cellWidth: 30, halign: 'center' },
            },
            margin: { left: 15 },
          });
        }
      } catch (err) {
        console.warn(`Could not fetch members for team ${team.ID}`);
      }
      
      // Pied de page
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${i + 2} of ${filteredAndSortedTeams.length + 1}`, pageWidth - 30, pageHeight - 10);
      doc.text(`Laboratory: ${labName}`, 15, pageHeight - 10);
    }
    
    // ========== PAGE RÉCAPITULATIVE ==========
    doc.addPage();
    
    doc.setFontSize(18);
    doc.setTextColor(40, 40, 40);
    doc.text('Teams Summary', pageWidth / 2, 25, { align: 'center' });
    
    const summaryData = filteredAndSortedTeams.map(team => [
      team.name,
      team.current_leader?.full_name || 'Not assigned',
      (team.member_count || 0).toString(),
      (team.stats?.total_pubs || 0).toString(),
      (team.stats?.avg_h_index || 0).toFixed(1),
      team.is_active !== false ? 'Active' : 'Inactive',
    ]);
    
    autoTable(doc, {
      startY: 35,
      head: [['Team Name', 'Leader', 'Members', 'Publications', 'H-Index', 'Status']],
      body: summaryData,
      theme: 'grid',
      headStyles: {
        fillColor: [22, 163, 74],
        textColor: 255,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 10,
        cellPadding: 4,
      },
      columnStyles: {
        0: { cellWidth: 60 },
        1: { cellWidth: 55 },
        2: { cellWidth: 25, halign: 'center' },
        3: { cellWidth: 30, halign: 'center' },
        4: { cellWidth: 25, halign: 'center' },
        5: { cellWidth: 30, halign: 'center' },
      },
      margin: { left: 15 },
    });
    
    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    
    // Top performers
    if (finalY < pageHeight - 60) {
      doc.setFontSize(14);
      doc.setTextColor(60, 60, 60);
      doc.text('Top Performing Teams', 15, finalY + 20);
      
      const topByPubs = [...teams]
        .sort((a, b) => (b.stats?.total_pubs || 0) - (a.stats?.total_pubs || 0))
        .slice(0, 3);
      
      const topPerformersData = topByPubs.map((t, idx) => [
        `${idx + 1}. ${t.name}`,
        `${t.stats?.total_pubs || 0} publications`,
        `H-Index: ${(t.stats?.avg_h_index || 0).toFixed(1)}`,
      ]);
      
      autoTable(doc, {
        startY: finalY + 28,
        head: [['Rank', 'Publications', 'H-Index']],
        body: topPerformersData,
        theme: 'plain',
        styles: {
          fontSize: 10,
          cellPadding: 3,
        },
        margin: { left: 15 },
      });
    }
    
    // Pied de page final
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text(`Page ${filteredAndSortedTeams.length + 2} of ${filteredAndSortedTeams.length + 2}`, pageWidth - 30, pageHeight - 10);
    doc.text(`Laboratory: ${labName} - Report generated on ${new Date().toLocaleDateString()}`, 15, pageHeight - 10);
    
    // Sauvegarder le PDF
    doc.save(`teams_report_${labName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
    
    setSuccessMessage('PDF report generated successfully');
    setTimeout(() => setSuccessMessage(null), 3000);
    
  } catch (err) {
    console.error('Error generating PDF:', err);
    alert('Failed to generate PDF report');
  }
};

  const handleRefreshTeams = async () => {
    if (labId) {
      setRefreshing(true);
      await fetchTeams(labId);
      setRefreshing(false);
    }
  };

  // État vide : pas de laboratoire
  if (!loading && !labId && labs.length === 0 && !error) {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FlaskConical className="w-8 h-8 text-primary-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Laboratory Found</h3>
          <p className="text-gray-600 mb-6">
            You need to create a laboratory before you can manage teams.
          </p>
          <button
            onClick={() => setShowCreateLabModal(true)}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Your First Laboratory
          </button>
        </div>

        {/* Create Laboratory Modal */}
        {showCreateLabModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Create Laboratory</h3>
                <button onClick={() => setShowCreateLabModal(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Laboratory Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newLabData.name}
                    onChange={(e) => setNewLabData({...newLabData, name: e.target.value})}
                    placeholder="e.g., Computer Science Laboratory"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Institution
                  </label>
                  <input
                    type="text"
                    value={newLabData.institution}
                    onChange={(e) => setNewLabData({...newLabData, institution: e.target.value})}
                    placeholder="e.g., University of Science"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={newLabData.description}
                    onChange={(e) => setNewLabData({...newLabData, description: e.target.value})}
                    placeholder="Brief description of the laboratory..."
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Website (optional)
                  </label>
                  <input
                    type="url"
                    value={newLabData.website}
                    onChange={(e) => setNewLabData({...newLabData, website: e.target.value})}
                    placeholder="https://..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowCreateLabModal(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateLaboratory}
                    disabled={!newLabData.name.trim() || saving}
                    className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Creating...' : 'Create Laboratory'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-red-800 font-medium">Error loading data</p>
        </div>
        <p className="text-red-700">{error}</p>
        <div className="flex gap-3 mt-4">
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
          >
            Retry
          </button>
          <button 
            onClick={() => setShowCreateLabModal(true)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700"
          >
            Create Laboratory
          </button>
        </div>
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

      {/* Header with lab info and actions */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{labName}</h2>
              <p className="text-gray-600">Manage your research teams and members</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefreshTeams}
              disabled={refreshing}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Refresh data"
            >
              <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleExportPDF}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export PDF
            </button>
            <button 
              onClick={() => {
                setFormData({ name: '', description: '', is_active: true });
                setShowAddModal(true);
              }}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create New Team
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          icon={Building2}
          label="Total Teams"
          value={stats.total_teams}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={CheckCircle}
          label="Active Teams"
          value={stats.active_teams}
          iconColor="bg-green-600"
        />
        <StatCard
          icon={Users}
          label="Total Members"
          value={stats.total_members}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={Award}
          label="Total Pubs"
          value={Math.round(stats.avg_publications * stats.total_teams)}
          iconColor="bg-blue-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Citations"
          value={stats.total_citations}
          iconColor="bg-orange-600"
        />
        <StatCard
          icon={BarChart3}
          label="Avg H-Index"
          value={stats.avg_h_index.toFixed(1)}
          iconColor="bg-pink-600"
        />
      </div>

      {/* Teams Table - version simplifiée pour quand il n'y a pas d'équipes */}
      {teams.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-primary-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Teams Yet</h3>
          <p className="text-gray-600 mb-6">Create your first research team to get started.</p>
          <div className="flex items-center justify-center gap-3">
            <button 
              onClick={() => {
                setFormData({ name: '', description: '', is_active: true });
                setShowAddModal(true);
              }}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Create New Team
            </button>
            <button 
              onClick={openAddTeamWithMembersModal}
              className="px-6 py-3 border border-primary-600 text-primary-600 rounded-lg font-medium hover:bg-primary-50 transition-colors inline-flex items-center gap-2"
            >
              <UserPlus className="w-5 h-5" />
              Add Team with Members
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Filters and Search */}
          <div className="bg-white rounded-xl shadow-sm p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search teams by name, leader or description..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                >
                  <Filter className="w-4 h-4" />
                  Filters
                  <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                </button>

                {/* NOUVEAU BOUTON ADD TEAM AVEC MEMBRES */}
                <button
                  onClick={openAddTeamWithMembersModal}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Team with Members
                </button>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">
                  {filteredAndSortedTeams.length} teams
                </span>
              </div>
            </div>
            
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="all">All Teams</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Inactive Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Sort By</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="publications">Publications</option>
                    <option value="members">Members</option>
                    <option value="h_index">H-Index</option>
                    <option value="name">Name</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Order</label>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Teams Table */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Leader</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Members</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">H-Index</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAndSortedTeams.map((team, index) => (
                    <tr key={team.ID} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getTeamGradient(index)} text-white flex items-center justify-center font-semibold text-sm mr-3`}>
                            {getTeamInitial(team.name)}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{team.name}</div>
                            {team.description && (
                              <div className="text-xs text-gray-500 truncate max-w-xs">{team.description}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {team.current_leader?.full_name || 'Not assigned'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {team.current_leader?.email || '—'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{team.member_count || 0}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{team.stats?.total_pubs || 0}</div>
                        {team.stats?.growth_rate !== undefined && team.stats.growth_rate !== 0 && (
                          <div className={`text-xs flex items-center gap-1 ${
                            team.stats.growth_rate >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {team.stats.growth_rate >= 0 ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            {Math.abs(team.stats.growth_rate)}%
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{team.stats?.avg_h_index?.toFixed(1) || '0.0'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          team.is_active !== false
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {team.is_active !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => openTeamDetails(team)}
                            className="px-3 py-1 text-xs font-medium text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
                            title="View Details"
                          >
                            Details
                          </button>
                          <button 
                            onClick={() => openEditModal(team)}
                            className="p-2 text-gray-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="Edit Team"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => openDeleteModal(team)}
                            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Team"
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
          </div>

          {/* Team Performance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Teams by Publications</h3>
              <div className="space-y-3">
                {[...teams]
                  .sort((a, b) => (b.stats?.total_pubs || 0) - (a.stats?.total_pubs || 0))
                  .slice(0, 3)
                  .map((team, idx) => (
                    <div key={team.ID} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`text-lg font-bold ${
                          idx === 0 ? 'text-yellow-500' : 
                          idx === 1 ? 'text-gray-400' : 
                          'text-amber-600'
                        }`}>#{idx + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{team.name}</p>
                          <p className="text-xs text-gray-500">{team.stats?.total_pubs || 0} publications</p>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Largest Teams</h3>
              <div className="space-y-3">
                {[...teams]
                  .sort((a, b) => (b.member_count || 0) - (a.member_count || 0))
                  .slice(0, 3)
                  .map((team, idx) => (
                    <div key={team.ID} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`text-lg font-bold ${
                          idx === 0 ? 'text-yellow-500' : 
                          idx === 1 ? 'text-gray-400' : 
                          'text-amber-600'
                        }`}>#{idx + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{team.name}</p>
                          <p className="text-xs text-gray-500">{team.member_count || 0} members</p>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Highest H-Index</h3>
              <div className="space-y-3">
                {[...teams]
                  .sort((a, b) => (b.stats?.avg_h_index || 0) - (a.stats?.avg_h_index || 0))
                  .slice(0, 3)
                  .map((team, idx) => (
                    <div key={team.ID} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`text-lg font-bold ${
                          idx === 0 ? 'text-yellow-500' : 
                          idx === 1 ? 'text-gray-400' : 
                          'text-amber-600'
                        }`}>#{idx + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{team.name}</p>
                          <p className="text-xs text-gray-500">H-Index: {team.stats?.avg_h_index?.toFixed(1) || '0.0'}</p>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </>
      )}
      {/* NOUVELLE MODAL : Add Team with Members Selection */}
      {showAddTeamWithMembersModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Create New Team with Members</h3>
              <button 
                onClick={() => setShowAddTeamWithMembersModal(false)} 
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Colonne gauche : Formulaire */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Team Information</h4>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Team Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="e.g., Quantum Computing Team"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      placeholder="Brief description of the team's research focus..."
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                   {/* Section Team Leader */}
<div className="space-y-4">
  <h4 className="font-medium text-gray-900">Team Leader</h4>
  
  {/* Recherche de leader */}
  <div className="relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
    <input
      type="text"
      placeholder="Search for a team leader..."
      value={leaderSearchQuery}
      onChange={(e) => setLeaderSearchQuery(e.target.value)}
      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
    />
  </div>
  
  {/* Liste des leaders disponibles */}
  <div className="border border-gray-200 rounded-lg overflow-hidden">
    <div className="max-h-40 overflow-y-auto">
      {loadingLeaders ? (
        <div className="p-4 text-center">
          <Loader className="w-4 h-4 animate-spin text-primary-600 mx-auto" />
        </div>
      ) : filteredAvailableLeaders.length === 0 ? (
        <div className="p-4 text-center">
          <p className="text-sm text-gray-500">No available leaders found</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {filteredAvailableLeaders.map((leader: any) => {
            const isSelected = selectedLeaderId === leader.userId;
            
            return (
              <div
                key={leader.userId}
                className={`p-2 flex items-center justify-between hover:bg-gray-50 cursor-pointer transition-colors ${
                  isSelected ? 'bg-primary-50 border-l-4 border-l-primary-500' : ''
                }`}
                onClick={() => setSelectedLeaderId(isSelected ? null : leader.userId)}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-medium ${
                    isSelected ? 'bg-primary-600' : 'bg-gray-400'
                  }`}>
                    {leader.fullName?.charAt(0).toUpperCase() || '?'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{leader.fullName}</p>
                    <p className="text-xs text-gray-500">{leader.email}</p>
                  </div>
                </div>
                {isSelected && <CheckCircle className="w-4 h-4 text-primary-600" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
  
  {selectedLeaderId && (
    <p className="text-xs text-green-600">
      ✅ Team leader selected
    </p>
  )}
</div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Selected members:</span> {selectedMembers.length}
                    </p>
                    {selectedMembers.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {selectedMembers.slice(0, 5).map(id => {
                          const researcher = availableResearchers.find(r => (r.user_id || r.id) === id);
                          return (
                            <span key={id} className="inline-flex items-center px-2 py-1 bg-primary-100 text-primary-700 text-xs rounded-full">
                              {researcher?.first_name?.[0] || ''}{researcher?.last_name?.[0] || ''}
                            </span>
                          );
                        })}
                        {selectedMembers.length > 5 && (
                          <span className="text-xs text-gray-500">+{selectedMembers.length - 5} more</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Colonne droite : Liste des chercheurs disponibles */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Available Researchers</h4>
                  
                  {/* Recherche */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search researchers..."
                      value={researcherSearchQuery}
                      onChange={(e) => setResearcherSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                    />
                  </div>

                  {/* Liste */}
<div className="border border-gray-200 rounded-lg overflow-hidden">
  <div className="max-h-80 overflow-y-auto">
    {loadingResearchers ? (
      <div className="p-8 text-center">
        <Loader className="w-6 h-6 animate-spin text-primary-600 mx-auto" />
        <p className="text-sm text-gray-500 mt-2">Loading researchers...</p>
      </div>
    ) : filteredAvailableResearchers.length === 0 ? (
      <div className="p-8 text-center">
        <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
        <p className="text-sm text-gray-500">No available researchers found</p>
        <p className="text-xs text-gray-400 mt-1">All researchers are already in teams</p>
      </div>
    ) : (
      <div className="divide-y divide-gray-200">
        {filteredAvailableResearchers.map((researcher: any) => {
          const userId = researcher.userId;
          const isSelected = selectedMembers.includes(userId);
          const displayName = researcher.fullName || 'Unknown';
          const isAvailable = !researcher.isInTeam;
          
          return (
            <div
              key={userId || Math.random()}
              className={`p-3 flex items-center justify-between transition-colors ${
                isSelected 
                  ? 'bg-primary-50 border-l-4 border-l-primary-500 cursor-pointer' 
                  : isAvailable 
                    ? 'hover:bg-gray-50 cursor-pointer bg-green-50' 
                    : 'bg-red-50 opacity-60 cursor-not-allowed'
              }`}
              onClick={() => {
                if (isAvailable && userId) {
                  toggleMemberSelection(userId);
                }
              }}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium ${
                  isSelected ? 'bg-primary-600' : (isAvailable ? 'bg-green-500' : 'bg-red-500')
                }`}>
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-gray-900">
                      {displayName}
                    </p>
                    {!isAvailable && (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                        In Team
                      </span>
                    )}
                    {isAvailable && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                        Available
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    {researcher.email || researcher.username || 'No email'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {isSelected && (
                  <CheckCircle className="w-5 h-5 text-primary-600" />
                )}
                {!isAvailable && (
                  <X className="w-4 h-4 text-red-500" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
</div>
                  
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-500">
                      Click on a researcher to select/deselect them
                    </p>
                    {selectedMembers.length > 0 && (
                      <button
                        onClick={() => setSelectedMembers([])}
                        className="text-xs text-red-600 hover:text-red-700"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowAddTeamWithMembersModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
               <button
          onClick={handleCreateTeamWithMembers}
          disabled={!formData.name.trim() || saving}
          className="px-6 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
        >
          {saving ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Create Team {selectedMembers.length > 0 && `(${selectedMembers.length})`}
            </>
          )}
        </button>
            </div>
          </div>
        </div>
      )}


      {/* Create Team Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Create New Team</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g., Quantum Computing Team"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Brief description of the team's research focus..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateTeam}
                  disabled={!formData.name.trim() || saving}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Creating...' : 'Create Team'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {/* Edit Team Modal avec gestion des membres */}
{showEditModal && selectedTeam && (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <h3 className="text-xl font-bold text-gray-900">Edit Team: {selectedTeam.name}</h3>
        <button 
          onClick={() => {
            setShowEditModal(false);
            setSelectedToAdd([]);
            setSelectedToRemove([]);
          }} 
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-2 gap-6">
          {/* Colonne gauche : Formulaire et membres actuels */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Team Information</h4>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Team Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            
            {/* Membres actuels */}
{/* Membres actuels - Suppression immédiate */}
<div className="space-y-2">
  <div className="flex items-center justify-between">
    <h4 className="font-medium text-gray-900">Current Members</h4>
    <span className="text-xs text-gray-500">{editTeamMembers.length} member(s)</span>
  </div>
  
  <div className="border border-gray-200 rounded-lg overflow-hidden">
    <div className="max-h-56 overflow-y-auto">
      {loadingEditMembers ? (
        <div className="p-4 text-center">
          <Loader className="w-4 h-4 animate-spin text-primary-600 mx-auto" />
        </div>
      ) : editTeamMembers.length === 0 ? (
        <div className="p-6 text-center">
          <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-500">No members in this team</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {editTeamMembers.map((member: any) => (
            <MemberItem 
              key={member.user_id || member.id} 
              member={member} 
              selectedTeam={selectedTeam}
              onRemoveSuccess={(userId, fullName) => {
                // Mettre à jour la liste des membres localement
                setEditTeamMembers(prev => prev.filter(m => (m.user_id ) !== userId));
                // Ajouter le chercheur supprimé à la liste des disponibles
                setAvailableForEdit(prev => [...prev, {
                  userId: userId,
                  first_name: member.first_name || '',
                  last_name: member.last_name || '',
                  email: member.email || '',
                  username: member.username || '',
                  fullName: fullName,
                }]);
                setSuccessMessage(`${fullName} removed from team`);
                setTimeout(() => setSuccessMessage(null), 2000);
              }}
            />
          ))}
        </div>
      )}
    </div>
  </div>
</div>
          </div>

          {/* Colonne droite : Chercheurs disponibles à ajouter */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Add Researchers</h4>
            
            {/* Recherche */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search researchers to add..."
                value={editMemberSearchQuery}
                onChange={(e) => setEditMemberSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
              />
            </div>

            {/* Liste des disponibles */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="max-h-64 overflow-y-auto">
                {loadingEditMembers ? (
                  <div className="p-4 text-center">
                    <Loader className="w-4 h-4 animate-spin text-primary-600 mx-auto" />
                  </div>
                ) : filteredAvailableForEdit.length === 0 ? (
                  <div className="p-4 text-center">
                    <Users className="w-6 h-6 text-gray-300 mx-auto mb-1" />
                    <p className="text-sm text-gray-500">No researchers available</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {filteredAvailableForEdit.map((researcher: any) => {
                      const isSelected = selectedToAdd.includes(researcher.userId);
                      
                      return (
                        <div
                          key={researcher.userId}
                          className={`p-2 flex items-center justify-between hover:bg-gray-50 cursor-pointer transition-colors ${
                            isSelected ? 'bg-primary-50 border-l-4 border-l-primary-500' : ''
                          }`}
                          onClick={() => toggleAddSelection(researcher.userId)}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-medium ${
                              isSelected ? 'bg-primary-600' : 'bg-gray-400'
                            }`}>
                              {researcher.fullName?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{researcher.fullName}</p>
                              <p className="text-xs text-gray-500">{researcher.email}</p>
                            </div>
                          </div>
                          {isSelected && <CheckCircle className="w-4 h-4 text-primary-600" />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">
                Click on a researcher to select/deselect
              </p>
              {selectedToAdd.length > 0 && (
                <button
                  onClick={() => setSelectedToAdd([])}
                  className="text-xs text-red-600 hover:text-red-700"
                >
                  Clear all
                </button>
              )}
            </div>
            
            {selectedToAdd.length > 0 && (
              <p className="text-xs text-green-600">
                {selectedToAdd.length} researcher(s) selected to add
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
{/* Footer */}
<div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50">
  <button
    onClick={() => {
      setShowEditModal(false);
      setSelectedToAdd([]);
    }}
    className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-white transition-colors"
  >
    Cancel
  </button>
  <button
    onClick={handleUpdateTeamWithMembers}
    disabled={!formData.name.trim() || saving}
    className="px-6 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
  >
    {saving ? (
      <>
        <Loader className="w-4 h-4 animate-spin" />
        Saving...
      </>
    ) : (
      <>
        <CheckCircle className="w-4 h-4" />
        Save Changes
        {selectedToAdd.length > 0 && (
          <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
            +{selectedToAdd.length}
          </span>
        )}
      </>
    )}
  </button>
</div>
    </div>
  </div>
)}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedTeam && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Delete Team</h3>
            <p className="text-gray-600 text-center mb-6">
              Are you sure you want to delete <span className="font-semibold">{selectedTeam.name}</span>? 
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteTeam}
                disabled={saving}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Deleting...' : 'Delete Team'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team Details Modal */}
      {showTeamDetailsModal && selectedTeam && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">{selectedTeam.name}</h3>
                {selectedTeam.description && (
                  <p className="text-gray-600 text-sm mt-1">{selectedTeam.description}</p>
                )}
              </div>
              <button onClick={() => setShowTeamDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
                <p className="text-xs text-gray-600 mb-1">Leader</p>
                <p className="text-lg font-semibold text-gray-900">
                  {selectedTeam.current_leader?.full_name || 'Not assigned'}
                </p>
                {selectedTeam.current_leader?.email && (
                  <p className="text-xs text-gray-600 mt-1">{selectedTeam.current_leader.email}</p>
                )}
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4">
                <p className="text-xs text-gray-600 mb-1">Members</p>
                <p className="text-lg font-semibold text-gray-900">{selectedTeam.member_count || 0}</p>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4">
                <p className="text-xs text-gray-600 mb-1">Publications</p>
                <p className="text-lg font-semibold text-gray-900">{selectedTeam.stats?.total_pubs || 0}</p>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4">
                <p className="text-xs text-gray-600 mb-1">H-Index</p>
                <p className="text-lg font-semibold text-gray-900">{selectedTeam.stats?.avg_h_index?.toFixed(1) || '0.0'}</p>
              </div>

              <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4">
                <p className="text-xs text-gray-600 mb-1">Citations</p>
                <p className="text-lg font-semibold text-gray-900">{selectedTeam.stats?.total_citations || 0}</p>
              </div>

              <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-lg p-4">
                <p className="text-xs text-gray-600 mb-1">Status</p>
                <p className={`text-lg font-semibold ${selectedTeam.is_active !== false ? 'text-green-600' : 'text-gray-600'}`}>
                  {selectedTeam.is_active !== false ? 'Active' : 'Inactive'}
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => setShowTeamDetailsModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  openEditModal(selectedTeam);
                  setShowTeamDetailsModal(false);
                }}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors"
              >
                Edit Team
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};