// pages/team/TeamMembersWithPublications.tsx
// Version corrigée - utilise l'ID du chercheur pour récupérer ses publications

import React, { useState, useEffect } from 'react';
import { TeamLayout } from '../../components/layout/teamlayout';
import { 
  Users, 
  Search, 
  Loader, 
  AlertCircle, 
  BookOpen, 
  ChevronDown, 
  ChevronUp,
  FileText,
  ExternalLink,
  Calendar,
  Award
} from 'lucide-react';
import { getTeamMembers, getTeamStats } from '../../services/api';
import API from '../../services/api';

interface Publication {
  id: number;
  title: string;
  publication_year: number;
  citation_count: number;
  journal_name: string;
  doi?: string;
  openalex_url?: string;
}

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
  publications?: Publication[];
  loading_publications?: boolean;
}

interface TeamStats {
  team_name: string;
  member_count: number;
  avg_h_index: number;
  total_pubs: number;
  total_citations: number;
  leader: string | null;
}

export const TeamMembersWithPublications: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamId, setTeamId] = useState<number | null>(null);
  const [expandedMember, setExpandedMember] = useState<number | null>(null);
  const [loadingPublications, setLoadingPublications] = useState<number | null>(null);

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

  const fetchTeamData = async (id: number) => {
    setLoading(true);
    setError(null);
    
    try {
      const [membersResponse, statsResponse] = await Promise.all([
        getTeamMembers(id),
        getTeamStats(id)
      ]);
      
      const membersWithPublications = membersResponse.data.map((member: TeamMember) => ({
        ...member,
        publications: [],
        loading_publications: false
      }));
      
      setMembers(membersWithPublications);
      setStats(statsResponse.data);
    } catch (err: any) {
      console.error('Error fetching team data:', err);
      setError('Impossible de charger les données de l\'équipe');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Récupère les publications d'un chercheur via l'endpoint /publications/
   * en filtrant par l'ID du chercheur dans les coauthors
   */
 // pages/team/TeamMembersWithPublications.tsx
// Version simplifiée de fetchMemberPublications

const fetchMemberPublications = async (userId: number, memberName: string) => {
  setLoadingPublications(userId);
  
  try {
    console.log(`Fetching publications for user ${userId}...`);
    
    // Utiliser le nouvel endpoint
    const response = await API.get(`/publications/publications/by-researcher/?user_id=${userId}`);
    
    console.log('Response:', response.data);
    
    const publications = response.data.publications || [];
    
    console.log(`Found ${publications.length} publications for ${memberName}`);
    
    setMembers(prev => prev.map(member => 
      member.user_id === userId 
        ? { ...member, publications: publications.slice(0, 50), loading_publications: false }
        : member
    ));
    
  } catch (error) {
    console.error('Error fetching publications:', error);
    setMembers(prev => prev.map(member => 
      member.user_id === userId 
        ? { ...member, publications: [], loading_publications: false }
        : member
    ));
  } finally {
    setLoadingPublications(null);
  }
};

  const toggleMemberPublications = (userId: number, memberName: string) => {
    if (expandedMember === userId) {
      setExpandedMember(null);
    } else {
      setExpandedMember(userId);
      const member = members.find(m => m.user_id === userId);
      
      if (member && (!member.publications || member.publications.length === 0) && !member.loading_publications) {
        fetchMemberPublications(userId, memberName);
      }
    }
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
    member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (member.research_field && member.research_field.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (loading) {
    return (
      <TeamLayout title="Team Members" subtitle="Loading team members...">
        <div className="flex items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      </TeamLayout>
    );
  }

  if (error) {
    return (
      <TeamLayout title="Team Members" subtitle="Error">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <div className="text-red-700">{error}</div>
        </div>
      </TeamLayout>
    );
  }

  return (
    <TeamLayout 
      title="Team Members" 
      subtitle={`${stats?.team_name || 'Team'} • ${stats?.member_count || 0} members`}
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Members</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.member_count || 0}</p>
            </div>
            <Users className="w-8 h-8 text-primary-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Publications</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.total_pubs || 0}</p>
            </div>
            <BookOpen className="w-8 h-8 text-green-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Average H-Index</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.avg_h_index || 0}</p>
            </div>
            <Award className="w-8 h-8 text-purple-600" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Citations</p>
              <p className="text-2xl font-bold text-gray-900">{(stats?.total_citations || 0).toLocaleString()}</p>
            </div>
            <FileText className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search members..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Research Field</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Publications</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">H-Index</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMembers.map((member, index) => (
                <React.Fragment key={member.user_id}>
                  <tr className="hover:bg-gray-50 transition-colors">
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
                        onClick={() => toggleMemberPublications(member.user_id, member.full_name)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1"
                      >
                        {expandedMember === member.user_id ? (
                          <>Hide <ChevronUp className="w-4 h-4" /></>
                        ) : (
                          <>Show Publications <ChevronDown className="w-4 h-4" /></>
                        )}
                      </button>
                    </td>
                  </tr>
                  
                  {/* Publications Row */}
                  {expandedMember === member.user_id && (
                    <tr className="bg-gray-50">
                      <td colSpan={6} className="px-6 py-4">
                        <div className="space-y-3">
                          <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-primary-600" />
                            Publications by {member.full_name}
                          </h4>
                          
                          {loadingPublications === member.user_id ? (
                            <div className="flex justify-center py-8">
                              <Loader className="w-6 h-6 animate-spin text-primary-600" />
                              <span className="ml-2 text-gray-500">Loading publications...</span>
                            </div>
                          ) : member.publications && member.publications.length > 0 ? (
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                              {member.publications.map((pub) => (
                                <div key={pub.id} className="bg-white rounded-lg p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                                  <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                      <h5 className="text-sm font-medium text-gray-900 mb-1">
                                        {pub.title}
                                      </h5>
                                      <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                                        {pub.journal_name && (
                                          <span className="flex items-center gap-1">
                                            <BookOpen className="w-3 h-3" />
                                            {pub.journal_name}
                                          </span>
                                        )}
                                        {pub.publication_year && (
                                          <span className="flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            {pub.publication_year}
                                          </span>
                                        )}
                                        {pub.citation_count > 0 && (
                                          <span className="flex items-center gap-1 text-green-600">
                                            <Award className="w-3 h-3" />
                                            {pub.citation_count} citations
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    {pub.openalex_url && (
                                      <a
                                        href={pub.openalex_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-gray-400 hover:text-primary-600 transition-colors"
                                      >
                                        <ExternalLink className="w-4 h-4" />
                                      </a>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-8 text-gray-500">
                              <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                              <p className="text-sm">No publications found for this researcher</p>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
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
    </TeamLayout>
  );
};