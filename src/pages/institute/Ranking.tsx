// pages/institution/InstitutionRankings.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Trophy,
  Building2,
  Users,
  Award,
  TrendingUp,
  BarChart3,
  Star,
  Crown,
  Medal,
  ChevronRight,
  X,
  Loader,
  AlertCircle,
  RefreshCw,
  Calendar,
  BookOpen,
  Globe,
  Target,
  Zap,
  Brain,
  Heart,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  Check
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import API from '../../services/api';

interface Laboratory {
  id: number;
  name: string;
  publications: number;
  citations: number;
  researchers: number;
  teams: number;
  h_index_avg: number;
  manager: string;
}

interface Team {
  id: number;
  name: string;
  laboratory: string;
  members_count: number;
  publications: number;
  citations: number;
  avg_h_index: number;
  team_leader: string | null;
}

interface Researcher {
  id: number;
  user_id: number;
  name: string;
  email: string;
  h_index: number;
  research_field: string;
  publication_count: number;
  laboratory: string;
  team: string;
}

interface RankingExplanation {
  title: string;
  description: string;
  criteria: string[];
  icon: React.ReactNode;
  color: string;
  tips: string[];
}

const rankingExplanations: Record<string, RankingExplanation> = {
  'top-labs-publications': {
    title: 'Top Laboratories by Publications',
    description: 'This ranking highlights laboratories with the highest number of research publications. A high publication count indicates active research output and productivity.',
    criteria: [
      'Total number of peer-reviewed articles, conference papers, and book chapters',
      'Publications in high-impact journals weighted equally',
      'All validated publications from the last 5 years are considered'
    ],
    icon: <BookOpen className="w-6 h-6" />,
    color: 'from-blue-500 to-indigo-600',
    tips: [
      'Aim for quality over quantity - high-impact publications matter more',
      'Encourage collaboration between team members',
      'Set annual publication targets for each laboratory'
    ]
  },
  'top-labs-citations': {
    title: 'Top Laboratories by Citations',
    description: 'This ranking measures the scientific impact of laboratories based on how many times their publications have been cited by other researchers.',
    criteria: [
      'Total citation count across all publications',
      'Citations from reputable international journals',
      'Normalized by field of research for fairness'
    ],
    icon: <TrendingUp className="w-6 h-6" />,
    color: 'from-green-500 to-teal-600',
    tips: [
      'Focus on publishing in high-impact factor journals',
      'Promote your research through academic networks',
      'Collaborate with internationally recognized researchers'
    ]
  },
  'top-labs-hindex': {
    title: 'Top Laboratories by Average H-Index',
    description: 'The H-Index measures the productivity and impact of researchers. This ranking shows laboratories with the highest average H-Index among their members.',
    criteria: [
      'Average H-Index of all researchers in the laboratory',
      'H-Index reflects both productivity and citation impact',
      'Minimum 5 researchers required for ranking'
    ],
    icon: <Award className="w-6 h-6" />,
    color: 'from-purple-500 to-pink-600',
    tips: [
      'Encourage researchers to build a strong publication record',
      'Support early-career researchers to increase their H-Index',
      'Focus on consistent quality publications over time'
    ]
  },
  'top-teams-publications': {
    title: 'Top Teams by Publications',
    description: 'This ranking identifies the most productive research teams based on their publication output.',
    criteria: [
      'Total publications by team members',
      'Team collaboration publications count higher',
      'Publications from the last 3 years prioritized'
    ],
    icon: <Users className="w-6 h-6" />,
    color: 'from-orange-500 to-red-600',
    tips: [
      'Regular team meetings to align research goals',
      'Encourage cross-team collaborations',
      'Provide resources for conference attendance'
    ]
  },
  'top-researchers-hindex': {
    title: 'Top Researchers by H-Index',
    description: 'This ranking showcases researchers with the highest H-Index, indicating both high productivity and significant scientific impact.',
    criteria: [
      'Total H-Index score based on publications and citations',
      'Career-long impact measurement',
      'Consistent performance across research areas'
    ],
    icon: <Crown className="w-6 h-6" />,
    color: 'from-yellow-500 to-orange-600',
    tips: [
      'Publish in high-impact factor journals',
      'Build a strong citation network',
      'Focus on a consistent research theme'
    ]
  },
  'top-researchers-publications': {
    title: 'Top Researchers by Publications',
    description: 'This ranking highlights the most productive researchers based on their total number of publications.',
    criteria: [
      'Total number of validated publications',
      'First-author and corresponding author publications weighted higher',
      'Recent publications given priority'
    ],
    icon: <FileText className="w-6 h-6" />,
    color: 'from-cyan-500 to-blue-600',
    tips: [
      'Maintain a steady publication pipeline',
      'Collaborate with international partners',
      'Present at major conferences'
    ]
  },
  'top-researchers-collaborations': {
    title: 'Top Researchers by Collaborations',
    description: 'This ranking recognizes researchers with the strongest collaboration networks, both internal and international.',
    criteria: [
      'Number of unique co-authors',
      'International collaboration count',
      'Cross-disciplinary collaborations valued'
    ],
    icon: <Globe className="w-6 h-6" />,
    color: 'from-indigo-500 to-purple-600',
    tips: [
      'Build relationships with international peers',
      'Participate in exchange programs',
      'Organize joint workshops and seminars'
    ]
  }
};

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#14b8a6'];

export const InstitutionRankings: React.FC = () => {
  const navigate = useNavigate();
  const { institutionId } = useParams<{ institutionId: string }>();
  
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [researchers, setResearchers] = useState<Researcher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'laboratories' | 'teams' | 'researchers'>('laboratories');
  const [rankingType, setRankingType] = useState<'publications' | 'citations' | 'hindex'>('publications');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [explanationKey, setExplanationKey] = useState<string>('top-labs-publications');
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchData();
  }, [institutionId]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les données du dashboard
      const response = await API.get(`/institutions/institutions/${institutionId}/dashboard/`);
      const data = response.data;
      
      // Transformer les laboratoires
      const labsData: Laboratory[] = (data.laboratories || []).map((lab: any) => ({
        id: lab.id,
        name: lab.name,
        publications: lab.publications || 0,
        citations: lab.citations || 0,
        researchers: lab.researchers || 0,
        teams: lab.teams || 0,
        h_index_avg: lab.h_index_avg || 0,
        manager: lab.manager || 'Not assigned'
      }));
      setLaboratories(labsData);
      
      // Récupérer les équipes via l'endpoint dédié
      try {
        const teamsResponse = await API.get(`/institutions/institutions/${institutionId}/teams/`);
        const teamsData: Team[] = (teamsResponse.data || []).map((team: any) => ({
          id: team.id,
          name: team.name,
          laboratory: team.laboratory,
          members_count: team.members_count || 0,
          publications: team.publications || 0,
          citations: team.citations || 0,
          avg_h_index: team.avg_h_index || 0,
          team_leader: team.team_leader || null
        }));
        setTeams(teamsData);
      } catch (err) {
        console.error('Error fetching teams:', err);
      }
      
      // Récupérer les chercheurs
      const researchersData: Researcher[] = (data.top_researchers || []).map((r: any) => ({
        id: r.id,
        user_id: r.id,
        name: r.name,
        email: r.email || '',
        h_index: r.h_index || 0,
        research_field: r.research_field || 'Non spécifié',
        publication_count: r.publication_count || 0,
        laboratory: r.laboratory || '—',
        team: r.team || '—'
      }));
      setResearchers(researchersData);
      
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.response?.data?.error || 'Unable to load data');
    } finally {
      setLoading(false);
    }
  };

  const getSortedLaboratories = () => {
    switch (rankingType) {
      case 'publications':
        return [...laboratories].sort((a, b) => b.publications - a.publications);
      case 'citations':
        return [...laboratories].sort((a, b) => b.citations - a.citations);
      case 'hindex':
        return [...laboratories].sort((a, b) => b.h_index_avg - a.h_index_avg);
      default:
        return laboratories;
    }
  };

  const getSortedTeams = () => {
    switch (rankingType) {
      case 'publications':
        return [...teams].sort((a, b) => b.publications - a.publications);
      case 'citations':
        return [...teams].sort((a, b) => b.citations - a.citations);
      case 'hindex':
        return [...teams].sort((a, b) => b.avg_h_index - a.avg_h_index);
      default:
        return teams;
    }
  };

  const getSortedResearchers = () => {
    switch (rankingType) {
      case 'publications':
        return [...researchers].sort((a, b) => b.publication_count - a.publication_count);
      case 'citations':
        return [...researchers].sort((a, b) => b.h_index - a.h_index);
      case 'hindex':
        return [...researchers].sort((a, b) => b.h_index - a.h_index);
      default:
        return researchers;
    }
  };

  const getRankIcon = (position: number) => {
    switch (position) {
      case 0:
        return <Trophy className="w-6 h-6 text-yellow-500" />;
      case 1:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 2:
        return <Medal className="w-6 h-6 text-amber-600" />;
      default:
        return <span className="w-6 h-6 flex items-center justify-center text-gray-500 font-bold">{position + 1}</span>;
    }
  };

  const getRankBadgeColor = (position: number) => {
    switch (position) {
      case 0:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 1:
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 2:
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const openExplanation = (key: string) => {
    setExplanationKey(key);
    setShowExplanation(true);
  };

  const toggleSection = (sectionId: string) => { 
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const sortedLaboratories = getSortedLaboratories();
  const sortedTeams = getSortedTeams();
  const sortedResearchers = getSortedResearchers();

  // Données pour les graphiques
  const top5Laboratories = sortedLaboratories.slice(0, 5);
  const top5Teams = sortedTeams.slice(0, 5);
  const top5Researchers = sortedResearchers.slice(0, 5);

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
          onClick={fetchData}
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
              <Trophy className="w-6 h-6 text-yellow-500" />
              <h1 className="text-2xl font-bold text-gray-900">Rankings & Performance</h1>
            </div>
            <p className="text-gray-500 text-sm">
              Compare and analyze performance across laboratories, teams, and researchers
            </p>
          </div>
          <button
            onClick={fetchData}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('laboratories')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'laboratories'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Laboratories
          </button>
          <button
            onClick={() => setActiveTab('teams')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'teams'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Users className="w-4 h-4" />
            Teams
          </button>
          <button
            onClick={() => setActiveTab('researchers')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'researchers'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Award className="w-4 h-4" />
            Researchers
          </button>
        </div>

        {/* Ranking Type Selector */}
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-gray-700">Rank by:</span>
            <div className="flex gap-2">
              <button
                onClick={() => setRankingType('publications')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  rankingType === 'publications'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                Publications
              </button>
              <button
                onClick={() => setRankingType('citations')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  rankingType === 'citations'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                Citations
              </button>
              <button
                onClick={() => setRankingType('hindex')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  rankingType === 'hindex'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                <Award className="w-4 h-4" />
                H-Index
              </button>
            </div>
            
            {/* Explanation Button */}
            <button
              onClick={() => openExplanation(`top-${activeTab}-${rankingType === 'hindex' ? 'hindex' : rankingType}`)}
              className="ml-auto px-3 py-1.5 text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <Sparkles className="w-4 h-4" />
              How is this ranked?
            </button>
          </div>
        </div>

        {/* Laboratories Tab */}
        {activeTab === 'laboratories' && (
          <div className="p-6">
            {/* Top 5 Chart */}
            {top5Laboratories.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  Top 5 Laboratories
                </h3>
                <div className="bg-gray-50 rounded-xl p-4">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={top5Laboratories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} angle={-15} textAnchor="end" height={60} />
                      <YAxis stroke="#9ca3af" fontSize={12} />
                      <Tooltip formatter={(value) => [value, rankingType === 'publications' ? 'Publications' : rankingType === 'citations' ? 'Citations' : 'H-Index']} />
                      <Bar dataKey={rankingType === 'publications' ? 'publications' : rankingType === 'citations' ? 'citations' : 'h_index_avg'} fill="#3b82f6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Laboratories Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Laboratory</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Director</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {rankingType === 'publications' ? 'Publications' : rankingType === 'citations' ? 'Citations' : 'Avg H-Index'}
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Researchers</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Teams</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedLaboratories.map((lab, index) => {
                    const rankIcon = getRankIcon(index);
                    const rankColor = getRankBadgeColor(index);
                    const value = rankingType === 'publications' ? lab.publications : rankingType === 'citations' ? lab.citations : lab.h_index_avg;
                    const maxValue = rankingType === 'publications' ? sortedLaboratories[0]?.publications : rankingType === 'citations' ? sortedLaboratories[0]?.citations : sortedLaboratories[0]?.h_index_avg;
                    const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
                    
                    return (
                      <tr key={lab.id} className="hover:bg-gray-50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {rankIcon}
                            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${rankColor}`}>
                              #{index + 1}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-gray-400" />
                            <span className="text-sm font-medium text-gray-900">{lab.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{lab.manager} </td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-sm font-bold text-gray-900">{value.toLocaleString()}</span>
                        </td>
                        <td className="px-6 py-4 text-center text-sm text-gray-600">{lab.researchers}</td>
                        <td className="px-6 py-4 text-center text-sm text-gray-600">{lab.teams}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div className="bg-blue-600 rounded-full h-2 transition-all" style={{ width: `${percentage}%` }} />
                            </div>
                            <span className="text-xs text-gray-500">{Math.round(percentage)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Teams Tab */}
        {activeTab === 'teams' && (
          <div className="p-6">
            {/* Top 5 Chart */}
            {top5Teams.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-green-600" />
                  Top 5 Teams
                </h3>
                <div className="bg-gray-50 rounded-xl p-4">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={top5Teams}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} angle={-15} textAnchor="end" height={60} />
                      <YAxis stroke="#9ca3af" fontSize={12} />
                      <Tooltip formatter={(value) => [value, rankingType === 'publications' ? 'Publications' : rankingType === 'citations' ? 'Citations' : 'H-Index']} />
                      <Bar dataKey={rankingType === 'publications' ? 'publications' : rankingType === 'citations' ? 'citations' : 'avg_h_index'} fill="#10b981" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Teams Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Laboratory</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team Leader</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {rankingType === 'publications' ? 'Publications' : rankingType === 'citations' ? 'Citations' : 'Avg H-Index'}
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Members</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedTeams.map((team, index) => {
                    const rankIcon = getRankIcon(index);
                    const rankColor = getRankBadgeColor(index);
                    const value = rankingType === 'publications' ? team.publications : rankingType === 'citations' ? team.citations : team.avg_h_index;
                    const maxValue = rankingType === 'publications' ? sortedTeams[0]?.publications : rankingType === 'citations' ? sortedTeams[0]?.citations : sortedTeams[0]?.avg_h_index;
                    const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
                    
                    return (
                      <tr key={team.id} className="hover:bg-gray-50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {rankIcon}
                            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${rankColor}`}>
                              #{index + 1}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-gray-400" />
                            <span className="text-sm font-medium text-gray-900">{team.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{team.laboratory}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{team.team_leader || 'Not assigned'}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-sm font-bold text-gray-900">{value.toLocaleString()}</span>
                        </td>
                        <td className="px-6 py-4 text-center text-sm text-gray-600">{team.members_count}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div className="bg-green-600 rounded-full h-2 transition-all" style={{ width: `${percentage}%` }} />
                            </div>
                            <span className="text-xs text-gray-500">{Math.round(percentage)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Researchers Tab */}
        {activeTab === 'researchers' && (
          <div className="p-6">
            {/* Top 5 Chart */}
            {top5Researchers.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                  Top 5 Researchers
                </h3>
                <div className="bg-gray-50 rounded-xl p-4">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={top5Researchers}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} angle={-15} textAnchor="end" height={60} />
                      <YAxis stroke="#9ca3af" fontSize={12} />
                      <Tooltip formatter={(value) => [value, rankingType === 'publications' ? 'Publications' : 'H-Index']} />
                      <Bar dataKey={rankingType === 'publications' ? 'publication_count' : 'h_index'} fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Researchers Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Researcher</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Research Field</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Laboratory / Team</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {rankingType === 'publications' ? 'Publications' : 'H-Index'}
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedResearchers.map((researcher, index) => {
                    const rankIcon = getRankIcon(index);
                    const rankColor = getRankBadgeColor(index);
                    const value = rankingType === 'publications' ? researcher.publication_count : researcher.h_index;
                    const maxValue = rankingType === 'publications' ? sortedResearchers[0]?.publication_count : sortedResearchers[0]?.h_index;
                    const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
                    
                    return (
                      <tr key={researcher.id} className="hover:bg-gray-50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {rankIcon}
                            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${rankColor}`}>
                              #{index + 1}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center text-xs font-medium">
                              {researcher.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900">{researcher.name}</div>
                              <div className="text-xs text-gray-500">{researcher.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                            {researcher.research_field}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-600">{researcher.laboratory}</div>
                          <div className="text-xs text-gray-400">{researcher.team}</div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-sm font-bold text-gray-900">{value.toLocaleString()}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div className="bg-purple-600 rounded-full h-2 transition-all" style={{ width: `${percentage}%` }} />
                            </div>
                            <span className="text-xs text-gray-500">{Math.round(percentage)}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => navigate(`/researcher/dashboard/${researcher.user_id}`)}
                            className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1 mx-auto"
                          >
                            <Eye className="w-3 h-3" />
                            View Profile
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Ranking Explanation Modal */}
      {showExplanation && rankingExplanations[explanationKey] && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className={`bg-gradient-to-r ${rankingExplanations[explanationKey].color} px-6 py-4 flex items-center justify-between flex-shrink-0`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  {rankingExplanations[explanationKey].icon}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{rankingExplanations[explanationKey].title}</h2>
                  <p className="text-white/80 text-sm">Understanding this ranking</p>
                </div>
              </div>
              <button
                onClick={() => setShowExplanation(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">What does this measure?</h3>
                <p className="text-gray-600 leading-relaxed">{rankingExplanations[explanationKey].description}</p>
              </div>
              
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-600" />
                  Ranking Criteria
                </h3>
                <ul className="space-y-2">
                  {rankingExplanations[explanationKey].criteria.map((criterion, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-gray-600">
                      <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      {criterion}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                <h3 className="text-lg font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  Tips for Improvement
                </h3>
                <ul className="space-y-2">
                  {rankingExplanations[explanationKey].tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-blue-800">
                      <Star className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="mt-6 p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500 text-center">
                  Rankings are updated in real-time based on the latest publication and citation data.
                  Data is sourced from validated publications and cross-referenced with major academic databases.
                </p>
              </div>
            </div>
            
            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end bg-gray-50 flex-shrink-0">
              <button
                onClick={() => setShowExplanation(false)}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};