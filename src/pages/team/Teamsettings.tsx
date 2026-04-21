import React, { useState, useEffect } from 'react';
import { TeamLayout } from '../../components/layout/teamlayout';
import { 
  Settings, 
  Users, 
  Save, 
  Loader, 
  AlertCircle,
  CheckCircle,
  UserPlus,
  UserMinus,
  Crown,
  Building2,
  Search,
  X,
  UserCheck,
  UserX
} from 'lucide-react';
import * as API from '../../services/api';

interface TeamMember {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  h_index?: number;
  research_field?: string;
  publication_count?: number;
}

interface Researcher {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  h_index?: number;
  research_field?: string;
  publication_count?: number;
  has_team?: boolean;
  team_id?: number;
  team_name?: string;
}

interface TeamLeader {
  id: number;
  username: string;
  email: string;
  full_name: string;
}

interface TeamInfo {
  ID: number;
  name: string;
  description: string;
  laboratory: number | null;
  laboratory_name: string;
  member_count: number;
  current_leader: TeamLeader | null;
}

// Interface pour le debug
interface DebugInfo {
  step: string;
  message: string;
  data?: any;
  timestamp: string;
}

export const TeamSettings: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // Team data
  const [teamInfo, setTeamInfo] = useState<TeamInfo | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  
  // Form state
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  
  // Member management
  const [showAddMember, setShowAddMember] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [availableResearchers, setAvailableResearchers] = useState<Researcher[]>([]);
  const [filteredResearchers, setFilteredResearchers] = useState<Researcher[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingMember, setAddingMember] = useState<number | null>(null);
  
  // Debug
  const [debugLogs, setDebugLogs] = useState<DebugInfo[]>([]);
  const [showDebug, setShowDebug] = useState(false);
  
  // Active tab
  const [activeTab, setActiveTab] = useState<'general' | 'members' | 'danger'>('general');

  // Helper pour ajouter un log de debug
  /*const addDebugLog = (step: string, message: string, data?: any) => {
    const log: DebugInfo = {
      step,
      message,
      data,
      timestamp: new Date().toLocaleTimeString()
    };
    setDebugLogs(prev => [...prev, log]);
    console.log(`[DEBUG][${step}]`, message, data || '');
  };*/

  useEffect(() => {
    loadTeamData();
  }, []);

  useEffect(() => {
    if (showAddMember) {
      loadAvailableResearchers();
    }
  }, [showAddMember]);

  const loadTeamData = async () => {
    try {
      //addDebugLog('loadTeamData', 'Loading team data...');
      
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      //addDebugLog('loadTeamData', 'User from localStorage', user);
      
      if (!user.team_id) {
        setError('No team associated with your account');
       // addDebugLog('loadTeamData', 'ERROR: No team_id in user');
        setLoading(false);
        return;
      }

      // Load team info
      const teamRes = await API.getTeam(user.team_id);
     // addDebugLog('loadTeamData', 'Team API response', teamRes.data);
      
      const teamData = teamRes.data;
      setTeamInfo(teamData);
      setTeamName(teamData.name);
      setTeamDescription(teamData.description || '');

      // Load members
      const membersRes = await API.getTeamMembers(user.team_id);
     // addDebugLog('loadTeamData', 'Members API response', { count: membersRes.data.length });
      
      setMembers(membersRes.data);

      setLoading(false);
     // addDebugLog('loadTeamData', 'Team data loaded successfully', { teamId: teamData.ID, members: membersRes.data.length });
    } catch (err) {
      //addDebugLog('loadTeamData', 'ERROR loading team data', err);
      console.error('Error loading team data:', err);
      setError('Failed to load team data');
      setLoading(false);
    }
  };

  const loadAvailableResearchers = async () => {
  setSearching(true);
  //addDebugLog('loadAvailableResearchers', 'Starting to load researchers...');
  
  try {
    let allResearchers: any[] = [];
    
    // Récupérer tous les chercheurs
    try {
      //addDebugLog('loadAvailableResearchers', 'Trying getAllResearchers endpoint...');
      const res = await API.getAllResearchers();
      
      if (Array.isArray(res.data)) {
        allResearchers = res.data;
      } else if (res.data.results) {
        allResearchers = res.data.results;
      }
      
     /* addDebugLog('loadAvailableResearchers', 'getAllResearchers response', { 
        count: allResearchers.length
      });*/
    } catch (err: any) {
      //addDebugLog('loadAvailableResearchers', 'getAllResearchers failed', { error: err.message });
    }
    
    // Récupérer toutes les équipes pour vérifier l'appartenance
    //addDebugLog('loadAvailableResearchers', 'Fetching all teams to check membership...');
    const teamsRes = await API.getTeams();
    const allTeams = Array.isArray(teamsRes.data) ? teamsRes.data : teamsRes.data?.results || [];
    //addDebugLog('loadAvailableResearchers', 'Teams loaded', { count: allTeams.length });
    
    // Créer un map des utilisateurs vers leurs équipes
    const userTeamMap = new Map<number, { teamId: number; teamName: string }>();
    
    for (const team of allTeams) {
      try {
        const teamId = team.ID || team.id;
        const membersRes = await API.getTeamMembers(teamId);
        const teamMembers = membersRes.data;
        
        teamMembers.forEach((member: any) => {
          const userId = member.user_id || member.id;
          if (userId) {
            userTeamMap.set(userId, {
              teamId: teamId,
              teamName: team.name
            });
          }
        });
      } catch (err) {
        // Ignorer les erreurs pour les équipes individuelles
      }
    }
    
    /*addDebugLog('loadAvailableResearchers', 'User-team mapping created', { 
      size: userTeamMap.size 
    });*/
    
    // Normaliser les chercheurs
    const normalizedResearchers: Researcher[] = allResearchers.map((r: any) => {
      const userId = r.user_id || r.user?.user_id || r.user?.id || r.id;
      const user = r.user || r;
      
      const teamInfo = userTeamMap.get(userId);
      
      return {
        user_id: userId,
        username: user.username || '',
        email: user.email || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        full_name: user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || 'Unknown',
        research_field: r.research_field || user.research_field,
        h_index: r.h_index,
        publication_count: r.publication_count,
        has_team: teamInfo !== undefined,
        team_id: teamInfo?.teamId,
        team_name: teamInfo?.teamName
      };
    });
    
    //addDebugLog('loadAvailableResearchers', 'Total researchers found', { count: normalizedResearchers.length });
    
    // Filtrer pour ne garder que ceux qui ne sont PAS déjà membres de CETTE équipe
    const memberIds = new Set(members.map(m => m.user_id));
    const available = normalizedResearchers.filter(r => !memberIds.has(r.user_id));
    
    /*addDebugLog('loadAvailableResearchers', 'Filtering complete', { 
      total: normalizedResearchers.length,
      currentMembers: Array.from(memberIds),
      available: available.length,
      availableList: available.map(r => ({ 
        id: r.user_id, 
        name: r.full_name, 
        has_team: r.has_team, 
        team: r.team_name 
      }))
    });*/
    
    setAvailableResearchers(available);
    setFilteredResearchers(available);
  } catch (err: any) {
    //addDebugLog('loadAvailableResearchers', 'ERROR', { error: err.message });
    setAvailableResearchers([]);
    setFilteredResearchers([]);
  } finally {
    setSearching(false);
  }
};

  const handleSearchResearchers = (query: string) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setFilteredResearchers(availableResearchers);
      return;
    }
    
    const lowerQuery = query.toLowerCase();
    const filtered = availableResearchers.filter(r => 
      r.full_name?.toLowerCase().includes(lowerQuery) ||
      r.email?.toLowerCase().includes(lowerQuery) ||
      r.username?.toLowerCase().includes(lowerQuery) ||
      r.research_field?.toLowerCase().includes(lowerQuery)
    );
    
    setFilteredResearchers(filtered);
  };

  const handleSaveGeneral = async () => {
    if (!teamInfo) return;
    
    setSaving(true);
    setError(null);
    setSuccessMessage(null);
    
    try {
      await API.updateTeam(teamInfo.ID, {
        name: teamName,
        description: teamDescription,
      });
      
      setSuccessMessage('Team information updated successfully');
      loadTeamData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update team');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (userId: number, memberName: string) => {
    if (!teamInfo) return;
    
    if (!confirm(`Are you sure you want to remove ${memberName} from the team?`)) {
      return;
    }
    
    try {
      await API.removeTeamMember(teamInfo.ID, userId);
      setMembers(members.filter(m => m.user_id !== userId));
      setSuccessMessage(`${memberName} removed from team`);
      
      if (showAddMember) {
        loadAvailableResearchers();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const handleAddMember = async (userId: number, researcherName: string) => {
    if (!teamInfo) return;
    
    setAddingMember(userId);
    
    try {
      await API.addTeamMember(teamInfo.ID, userId);
      
      setAvailableResearchers(prev => prev.filter(r => r.user_id !== userId));
      setFilteredResearchers(prev => prev.filter(r => r.user_id !== userId));
      
      const membersRes = await API.getTeamMembers(teamInfo.ID);
      setMembers(membersRes.data);
      
      setSuccessMessage(`${researcherName} added to team`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add member');
    } finally {
      setAddingMember(null);
    }
  };

  const handleSetLeader = async (userId: number) => {
    if (!teamInfo) return;
    
    try {
      await API.setTeamLeader(teamInfo.ID, userId);
      loadTeamData();
      setSuccessMessage('Team leader updated successfully');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to set team leader');
    }
  };

  const getAvatarInitials = (first_name?: string, last_name?: string): string => {
    return `${first_name?.[0] || ''}${last_name?.[0] || ''}`.toUpperCase() || '?';
  };

  if (loading) {
    return (
      <TeamLayout title="Team Settings" subtitle="Loading...">
        <div className="flex items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-600">Loading settings...</span>
        </div>
      </TeamLayout>
    );
  }

  if (error && !teamInfo) {
    return (
      <TeamLayout title="Team Settings" subtitle="Error">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-800">{error}</p>
        </div>
      </TeamLayout>
    );
  }

  return (
    <TeamLayout 
      title="Team Settings" 
      subtitle="Manage your team configuration and members"
    >
      {/* Debug Button */}
      {/* <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setShowDebug(!showDebug)}
          className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm shadow-lg hover:bg-gray-900 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4" />
          Debug ({debugLogs.length})
        </button>
        
        {showDebug && (
          <div className="absolute bottom-12 right-0 w-[500px] max-h-96 overflow-auto bg-gray-900 text-green-400 p-4 rounded-lg text-xs shadow-xl">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-bold text-white">Debug Logs</h4>
              <button onClick={() => setDebugLogs([])} className="text-gray-400 hover:text-white">Clear</button>
            </div>
            {debugLogs.map((log, idx) => (
              <div key={idx} className="mb-2 border-b border-gray-700 pb-1">
                <span className="text-gray-500">[{log.timestamp}]</span>{' '}
                <span className="text-blue-400">[{log.step}]</span>{' '}
                <span className="text-yellow-300">{log.message}</span>
                {log.data && (
                  <pre className="mt-1 text-gray-400 whitespace-pre-wrap">
                    {JSON.stringify(log.data, null, 2)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>*/}

      {/* Success/Error Messages */}
      {successMessage && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-green-800">{successMessage}</p>
          <button 
            onClick={() => setSuccessMessage(null)}
            className="ml-auto text-green-600 hover:text-green-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-red-800">{error}</p>
          <button 
            onClick={() => setError(null)}
            className="ml-auto text-red-600 hover:text-red-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex gap-6 px-6">
            <button
              onClick={() => setActiveTab('general')}
              className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'general'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Settings className="w-4 h-4 inline mr-2" />
              General
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'members'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users className="w-4 h-4 inline mr-2" />
              Members ({members.length})
            </button>
            <button
              onClick={() => setActiveTab('danger')}
              className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'danger'
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <AlertCircle className="w-4 h-4 inline mr-2" />
              Danger Zone
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* General Settings Tab */}
          {activeTab === 'general' && teamInfo && (
            <div className="max-w-2xl space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Name
                </label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter team name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={teamDescription}
                  onChange={(e) => setTeamDescription(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Describe your team's research focus..."
                />
              </div>

              {/* Laboratory - Read Only */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Laboratory
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-700">
                        {teamInfo.laboratory_name || 'No laboratory assigned'}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">
                    (Read only)
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={handleSaveGeneral}
                  disabled={saving}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Members Tab */}
          {activeTab === 'members' && (
            <div className="space-y-6">
              {/* Team Leader */}
              {teamInfo?.current_leader && (
                <div className="p-4 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Crown className="w-6 h-6 text-amber-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Team Leader</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {teamInfo.current_leader.full_name}
                      </p>
                      <p className="text-sm text-gray-600">{teamInfo.current_leader.email}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Add Member Button */}
              <div className="flex justify-between items-center">
                <h4 className="text-lg font-semibold text-gray-900">
                  Team Members ({members.length})
                </h4>
                <button
                  onClick={() => {
                    setShowAddMember(!showAddMember);
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Member
                </button>
              </div>

              {/* Add Member Panel */}
              {showAddMember && (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search researchers by name, email, or research field..."
                      value={searchQuery}
                      onChange={(e) => handleSearchResearchers(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  {searching ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader className="w-6 h-6 animate-spin text-blue-600" />
                      <span className="ml-2 text-gray-600">Loading researchers...</span>
                    </div>
                  ) : filteredResearchers.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      {searchQuery 
                        ? 'No researchers match your search.'
                        : availableResearchers.length === 0 
                          ? 'No researchers available to add. Make sure there are registered researchers in the system.'
                          : 'Type to search researchers...'}
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {filteredResearchers.map((researcher) => {
                        const hasTeam = researcher.has_team;
                        const isSameTeam = hasTeam && researcher.team_id === teamInfo?.ID;
                        
                        return (
                          <div 
                            key={researcher.user_id} 
                            className={`flex items-center justify-between p-3 bg-white rounded-lg border transition-shadow ${
                              hasTeam && !isSameTeam 
                                ? 'border-orange-200 bg-orange-50' 
                                : 'border-gray-200 hover:shadow-sm'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full text-white flex items-center justify-center font-semibold text-sm ${
                                hasTeam 
                                  ? (isSameTeam ? 'bg-gradient-to-br from-blue-500 to-blue-600' : 'bg-gradient-to-br from-orange-500 to-orange-600')
                                  : 'bg-gradient-to-br from-green-500 to-green-600'
                              }`}>
                                {getAvatarInitials(researcher.first_name, researcher.last_name)}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-gray-900">{researcher.full_name}</p>
                                  {hasTeam && !isSameTeam && (
                                    <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                                      <UserCheck className="w-3 h-3" />
                                      In {researcher.team_name || 'another team'}
                                    </span>
                                  )}
                                  {isSameTeam && (
                                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                      Already in this team
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-gray-600">{researcher.email}</p>
                                {researcher.research_field && (
                                  <p className="text-xs text-gray-500">{researcher.research_field}</p>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => handleAddMember(researcher.user_id, researcher.full_name)}
                              disabled={addingMember === researcher.user_id || (hasTeam && !isSameTeam)}
                              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-1 ${
                                hasTeam && !isSameTeam
                                  ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                  : 'bg-blue-600 text-white hover:bg-blue-700'
                              }`}
                              title={hasTeam && !isSameTeam ? 'Researcher already belongs to another team' : 'Add to team'}
                            >
                              {addingMember === researcher.user_id ? (
                                <>
                                  <Loader className="w-3 h-3 animate-spin" />
                                  Adding...
                                </>
                              ) : hasTeam && !isSameTeam ? (
                                <>
                                  <UserX className="w-3 h-3" />
                                  Unavailable
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-3 h-3" />
                                  Add
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Members List */}
              <div className="space-y-3">
                {members.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No members in this team yet.
                  </div>
                ) : (
                  members.map((member) => {
                    const isLeader = teamInfo?.current_leader?.id === member.user_id;
                    
                    return (
                      <div key={member.user_id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center font-semibold">
                            {getAvatarInitials(member.first_name, member.last_name)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-900">{member.full_name}</p>
                              {isLeader && (
                                <Crown className="w-4 h-4 text-amber-600" />
                              )}
                            </div>
                            <p className="text-sm text-gray-600">{member.email}</p>
                            {member.research_field && (
                              <p className="text-xs text-gray-500">{member.research_field}</p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {!isLeader && (
                            <button
                              onClick={() => handleSetLeader(member.user_id)}
                              className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                              title="Make Team Leader"
                            >
                              <Crown className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleRemoveMember(member.user_id, member.full_name)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remove Member"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Danger Zone Tab */}
          {activeTab === 'danger' && (
            <div className="max-w-2xl space-y-6">
              <div className="p-6 border-2 border-red-200 rounded-lg bg-red-50">
                <h4 className="text-lg font-semibold text-red-800 mb-2">Delete Team</h4>
                <p className="text-sm text-red-600 mb-4">
                  Once you delete a team, there is no going back. Please be certain.
                </p>
                <button
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
                  onClick={() => {
                    if (teamInfo && confirm(`Are you sure you want to delete "${teamInfo.name}"? This action cannot be undone.`)) {
                      API.deleteTeam(teamInfo.ID).then(() => {
                        alert('Team deleted');
                        window.location.href = '/dashboard';
                      }).catch(err => {
                        setError(err.response?.data?.error || 'Failed to delete team');
                      });
                    }
                  }}
                >
                  Delete Team
                </button>
              </div>

              <div className="p-6 border-2 border-orange-200 rounded-lg bg-orange-50">
                <h4 className="text-lg font-semibold text-orange-800 mb-2">Transfer Ownership</h4>
                <p className="text-sm text-orange-600 mb-4">
                  Transfer team ownership to another member.
                </p>
                <select 
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4"
                  onChange={(e) => {
                    const userId = Number(e.target.value);
                    if (userId && confirm('Are you sure you want to transfer team ownership?')) {
                      handleSetLeader(userId);
                    }
                  }}
                  defaultValue=""
                >
                  <option value="">Select new owner...</option>
                  {members.filter(m => teamInfo?.current_leader?.id !== m.user_id).map(m => (
                    <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </TeamLayout>
  );
};