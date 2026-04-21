// components/modals/TeamDetailsModal.tsx
import React, { useState, useEffect } from 'react';
import { X, Loader, Users, BookOpen, Globe, Trophy, AlertCircle, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as API_functions from '../../services/api';

interface TeamDetailsModalProps {
  teamId: number;
  teamName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface TeamMember {
  user_id: number;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  is_leader?: boolean;
  role?: string;
}

interface TeamInfo {
  ID: number;
  name: string;
  description?: string;
  laboratory?: {
    ID: number;
    name: string;
  };
}

export const TeamDetailsModal: React.FC<TeamDetailsModalProps> = ({
  teamId,
  teamName,
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamInfo, setTeamInfo] = useState<TeamInfo | null>(null);
  const [leader, setLeader] = useState<TeamMember | null>(null);
  const [stats, setStats] = useState({
    total_publications: 0,
    total_citations: 0,
    researcher_count: 0,
    avg_h_index: 0,
    total_coauthors: 0,
    internal_collabs: 0,
    external_collabs: 0,
    countries: 0,
  });

  // components/modals/TeamDetailsModal.tsx

useEffect(() => {
  console.log('=== TeamDetailsModal useEffect ===');
  console.log('isOpen:', isOpen);
  console.log('teamId:', teamId);
  
  if (isOpen && teamId) {
    console.log('✅ Déclenchement de fetchTeamDetails()');
    fetchTeamDetails();
  }
}, [isOpen, teamId]);

const fetchTeamDetails = async () => {
  console.log('=== fetchTeamDetails START ===');
  console.log('teamId:', teamId);
  
  setLoading(true);
  setError(null);

  try {
    // 1. Récupérer les infos de base de l'équipe
    console.log('📡 Appel getTeam...');
    const teamResponse = await API_functions.getTeam(teamId);
    console.log('✅ getTeam response:', teamResponse.data);
    setTeamInfo(teamResponse.data);

    // 2. Récupérer les membres
    console.log('📡 Appel getTeamMembers...');
    const membersResponse = await API_functions.getTeamMembers(teamId);
    console.log('✅ getTeamMembers response:', membersResponse.data);
    const membersData = Array.isArray(membersResponse.data) 
      ? membersResponse.data 
      : membersResponse.data.results || [];
    setTeamMembers(membersData);

    // 3. Récupérer le leader
    try {
      console.log('📡 Appel getTeamLeader...');
      const leaderResponse = await API_functions.getTeamLeader(teamId);
      console.log('✅ getTeamLeader response:', leaderResponse.data);
      setLeader(leaderResponse.data);
    } catch (err) {
      console.log('ℹ️ No leader set yet');
    }

    // 4. Récupérer les stats de l'équipe
    console.log('📡 Appel fetchTeamPublicationsStats...');
    await fetchTeamPublicationsStats(teamId, membersData.length);
    
    // 5. Récupérer les collaborations
    console.log('📡 Appel fetchTeamCollaborationsStats...');
    await fetchTeamCollaborationsStats(teamId);

    console.log('=== fetchTeamDetails END - SUCCESS ===');
  } catch (err: any) {
    console.error('❌ Error fetching team details:', err);
    console.error('Error details:', {
      message: err.message,
      response: err.response?.data,
      status: err.response?.status,
    });
    setError('Impossible de charger les détails de l\'équipe');
  } finally {
    setLoading(false);
  }
};

const fetchTeamPublicationsStats = async (teamId: number, memberCount: number) => {
  try {
    console.log(`📊 Récupération stats pour team ${teamId}...`);
    const statsResponse = await API_functions.getTeamStats(teamId);
    const statsData = statsResponse.data;
    
    console.log('✅ Stats response:', statsData);
    
    setStats(prev => {
      const newStats = {
        ...prev,
        total_publications: statsData.total_pubs || 0,
        total_citations: statsData.total_citations || 0,
        avg_h_index: statsData.avg_h_index || 0,
        researcher_count: statsData.member_count || memberCount,
      };
      console.log('📊 Nouveau state (stats):', newStats);
      return newStats;
    });
    
  } catch (err: any) {
    console.error('❌ Stats endpoint error:', err);
    console.error('Error details:', {
      message: err.message,
      response: err.response?.data,
      status: err.response?.status,
      url: err.config?.url,
    });
    setStats(prev => ({
      ...prev,
      researcher_count: memberCount,
    }));
  }
};

const fetchTeamCollaborationsStats = async (teamId: number) => {
  try {
    console.log(`🤝 Récupération collaborations pour team ${teamId}...`);
    const collabResponse = await API_functions.getTeamCollaborations(teamId);
    const collabData = collabResponse.data;
    
    console.log('✅ Collaborations response:', collabData);
    
    if (collabData) {
      setStats(prev => {
        const newStats = {
          ...prev,
          total_coauthors: collabData.totalCollaborators || 0,
          internal_collabs: collabData.internalCollabs || 0,
          external_collabs: collabData.externalCollabs || 0,
          countries: collabData.countries || 0,
        };
        console.log('🤝 Nouveau state (collaborations):', newStats);
        return newStats;
      });
    }
  } catch (err: any) {
    console.error('❌ Collaborations endpoint error:', err);
    console.error('Error details:', {
      message: err.message,
      response: err.response?.data,
      status: err.response?.status,
      url: err.config?.url,
    });
  }
};

  



  const handleGoToTeamDashboard = () => {
    onClose();
    navigate(`/team-leader/dashboard/${teamId}`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{teamName}</h2>
            {teamInfo?.laboratory && (
              <p className="text-sm text-gray-600 mt-1">{teamInfo.laboratory.name}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader className="w-8 h-8 animate-spin text-primary-600" />
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <span className="text-red-700">{error}</span>
            </div>
          ) : (
            <div className="space-y-6">
              {teamInfo?.description && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Description
                  </h3>
                  <p className="text-gray-700">{teamInfo.description}</p>
                </div>
              )}

              {/* Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-gradient-to-br from-blue-50 to-white rounded-lg p-4 border border-blue-100">
                  <div className="flex items-center gap-2 mb-2">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">Publications</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.total_publications}</p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-white rounded-lg p-4 border border-purple-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Globe className="w-4 h-4 text-purple-600" />
                    <p className="text-xs font-medium text-purple-600 uppercase tracking-wider">Co-auteurs</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.total_coauthors}</p>
                  {stats.total_coauthors > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {stats.internal_collabs} internes • {stats.external_collabs} externes
                    </p>
                  )}
                </div>

                <div className="bg-gradient-to-br from-green-50 to-white rounded-lg p-4 border border-green-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-4 h-4 text-green-600" />
                    <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Membres</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.researcher_count}</p>
                </div>

                <div className="bg-gradient-to-br from-amber-50 to-white rounded-lg p-4 border border-amber-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Trophy className="w-4 h-4 text-amber-600" />
                    <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">Avg H-Index</p>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">
                    {typeof stats.avg_h_index === 'number' ? stats.avg_h_index.toFixed(1) : '0.0'}
                  </p>
                </div>
              </div>

              {/* Collaboration Stats */}
              {stats.countries > 0 && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary-600" />
                    Réseau de collaboration
                  </h4>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div>
                      <p className="text-xs text-gray-500">Internes</p>
                      <p className="text-xl font-bold text-blue-600">{stats.internal_collabs}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Externes</p>
                      <p className="text-xl font-bold text-green-600">{stats.external_collabs}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Pays</p>
                      <p className="text-xl font-bold text-purple-600">{stats.countries}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Leader */}
              {leader && (
                <div className="border-t border-gray-200 pt-6">
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    Responsable de l'équipe
                  </h3>
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-primary-50 to-white rounded-lg border border-primary-100">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-semibold text-lg shadow-sm">
                      {leader.first_name?.[0]}{leader.last_name?.[0]}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {leader.first_name} {leader.last_name}
                      </p>
                      <p className="text-sm text-gray-600">{leader.email}</p>
                      <p className="text-xs text-gray-500">@{leader.username}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Members */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Membres ({teamMembers.length})
                </h3>
                {teamMembers.length === 0 ? (
                  <p className="text-gray-500 text-center py-4 bg-gray-50 rounded-lg">Aucun membre</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {teamMembers.map((member) => {
                      const initials = `${member.first_name?.[0] || ''}${member.last_name?.[0] || ''}`;
                      const isLeader = member.is_leader || member.role === 'leader';
                      return (
                        <div
                          key={member.user_id}
                          className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                            isLeader 
                              ? 'bg-primary-50 border border-primary-100' 
                              : 'bg-gray-50 hover:bg-gray-100'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 shadow-sm ${
                            isLeader 
                              ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white' 
                              : 'bg-gradient-to-br from-gray-400 to-gray-500 text-white'
                          }`}>
                            {initials || '?'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 text-sm truncate">
                              {member.first_name} {member.last_name}
                            </p>
                            <p className="text-xs text-gray-600 truncate">{member.email}</p>
                          </div>
                          {isLeader && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700 flex-shrink-0">
                              Leader
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors"
          >
            Fermer
          </button>
          <button
            onClick={handleGoToTeamDashboard}
            className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            Voir le dashboard
          </button>
        </div>
      </div>
    </div>
  );
};