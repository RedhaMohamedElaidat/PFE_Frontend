import React, { useState, useEffect } from 'react';
import { TeamLayout } from '../../components/layout/teamlayout';
import { StatCard } from '../../components/common/statcard';
import { 
  Trophy, 
  TrendingUp, 
  Users, 
  Target,
  CheckCircle,
  AlertCircle,
  Loader
} from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import * as API from '../../services/api';

// ==================== TYPES ====================
interface TeamData {
  id: number;
  name: string;
  description?: string;
  laboratory: number | null;
  laboratory_name?: string;
  members_count: number;
  member_count?: number;
}

// Interface alignée avec l'API Django
interface TeamStats {
  // Champs de l'API
  team_name?: string;
  member_count?: number;
  avg_h_index: number;
  total_pubs: number;
  total_citations: number;
  leader?: string;
  // Champs mappés pour l'UI
  total_publications: number;
  h_index: number;
}

interface ComparisonTeam extends TeamData {
  stats: TeamStats;
  selected: boolean;
}

// ==================== CONSTANTES ====================
const DEFAULT_STATS: TeamStats = {
  team_name: '',
  member_count: 0,
  avg_h_index: 0,
  total_pubs: 0,
  total_citations: 0,
  leader: '',
  total_publications: 0,
  h_index: 0,
};

// Helper pour normaliser les stats de l'API
const normalizeStats = (apiStats: any): TeamStats => {
  return {
    team_name: apiStats.team_name || '',
    member_count: apiStats.member_count || 0,
    avg_h_index: apiStats.avg_h_index || 0,
    total_pubs: apiStats.total_pubs || 0,
    total_citations: apiStats.total_citations || 0,
    leader: apiStats.leader || '',
    // Mapper vers les champs attendus par l'UI
    total_publications: apiStats.total_pubs || 0,
    h_index: apiStats.avg_h_index || 0,
  };
};

// ==================== COMPONENT ====================
export const CompareTeams: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [currentTeam, setCurrentTeam] = useState<TeamData | null>(null);
  const [currentTeamStats, setCurrentTeamStats] = useState<TeamStats>(DEFAULT_STATS);
  const [currentLab, setCurrentLab] = useState<{ id: number; name: string } | null>(null);
  const [availableTeams, setAvailableTeams] = useState<ComparisonTeam[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<ComparisonTeam[]>([]);
  const [timeRange, setTimeRange] = useState<'5year' | '3year' | '1year' | 'all'>('5year');

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Vérifier si localStorage est disponible
        const userStr = localStorage.getItem('user');
        if (!userStr) {
          setError('No user found. Please log in again.');
          setLoading(false);
          return;
        }
        
        const user = JSON.parse(userStr);
        console.log('User from localStorage:', user);
        
        if (!user.team_id) {
          setError('User team not found in localStorage');
          setLoading(false);
          return;
        }

        // STEP 1: Fetch current team
        console.log('STEP 1: Fetching current team with ID:', user.team_id);
        const currentTeamRes = await API.getTeam(user.team_id);
        const currTeamData = currentTeamRes.data;
        console.log('Current team data:', currTeamData);
        
        // Gérer le champ "ID" en majuscule
        const teamId = currTeamData.ID || currTeamData.id || currTeamData.pk || user.team_id;
        
        // Normaliser l'équipe courante
        const currTeam: TeamData = {
          id: Number(teamId),
          name: currTeamData.name || 'My Team',
          laboratory: currTeamData.laboratory ? Number(currTeamData.laboratory) : null,
          laboratory_name: currTeamData.laboratory_name || undefined,
          members_count: Number(currTeamData.member_count || currTeamData.members_count || 0)
        };
        
        console.log('Normalized current team:', currTeam);
        setCurrentTeam(currTeam);

        // STEP 2: Fetch current team stats
        console.log('STEP 2: Fetching current team stats...');
        try {
          const currStats = await API.getTeamStats(currTeam.id);
          const normalizedStats = normalizeStats(currStats.data);
          setCurrentTeamStats(normalizedStats);
          console.log('Current team stats (normalized):', normalizedStats);
        } catch (statsError) {
          console.warn('Could not fetch current team stats, using defaults');
          setCurrentTeamStats(DEFAULT_STATS);
        }

        // STEP 3: Determine laboratory
        console.log('STEP 3: Determining laboratory...');
        const labId = currTeam.laboratory;
        console.log('Laboratory ID:', labId);
        
        if (labId) {
          setCurrentLab({
            id: labId,
            name: currTeam.laboratory_name || `Laboratory ${labId}`
          });
        } else {
          console.warn('Team has no laboratory, will show all teams');
        }

        // STEP 4: Fetch all teams
        console.log('STEP 4: Fetching all teams...');
        const teamsResponse = await API.getTeams();
        console.log('Teams API response:', teamsResponse);
        
        // Gérer différents formats de réponse
        let allTeamsData: any[] = [];
        if (teamsResponse.data) {
          if (Array.isArray(teamsResponse.data)) {
            allTeamsData = teamsResponse.data;
          } else if (teamsResponse.data.results && Array.isArray(teamsResponse.data.results)) {
            allTeamsData = teamsResponse.data.results;
          } else if (teamsResponse.data.teams && Array.isArray(teamsResponse.data.teams)) {
            allTeamsData = teamsResponse.data.teams;
          }
        }
        
        console.log('All teams data:', allTeamsData);
        console.log('Number of teams:', allTeamsData.length);
        
        // Sauvegarder pour débogage
        setDebugInfo({
          teamsCount: allTeamsData.length,
          firstTeam: allTeamsData[0] || null,
          currentTeamLab: currTeam.laboratory
        });

        // Normaliser toutes les équipes
        const normalizedTeams: TeamData[] = allTeamsData
          .map((team: any): TeamData | null => {
            const teamId = team.ID || team.id || team.pk;
            if (!teamId) {
              console.warn('Team without ID:', team);
              return null;
            }
            
            return {
              id: Number(teamId),
              name: String(team.name || team.team_name || `Team ${teamId}`),
              laboratory: team.laboratory ? Number(team.laboratory) : null,
              laboratory_name: team.laboratory_name || undefined,
              members_count: Number(team.member_count || team.members_count || team.members?.length || 0)
            };
          })
          .filter((team): team is TeamData => team !== null);
        
        console.log('Normalized teams:', normalizedTeams);
        console.log('Current team ID:', currTeam.id);
        console.log('Current team lab:', currTeam.laboratory);

        // STEP 5: Filter teams for comparison
        let teamsToCompare: TeamData[] = [];
        
        if (currTeam.laboratory) {
          teamsToCompare = normalizedTeams.filter(team => {
            return team.laboratory === currTeam.laboratory && team.id !== currTeam.id;
          });
          console.log(`Found ${teamsToCompare.length} teams in same laboratory`);
        } else {
          teamsToCompare = normalizedTeams.filter(team => team.id !== currTeam.id);
          console.log(`No laboratory found, showing all ${teamsToCompare.length} other teams`);
        }

        // Si toujours pas d'équipes, prendre toutes les autres équipes
        if (teamsToCompare.length === 0) {
          console.warn('No teams found with same laboratory, trying all teams');
          teamsToCompare = normalizedTeams.filter(team => team.id !== currTeam.id);
        }

        // Limiter à 5 équipes maximum pour éviter les problèmes de performance
        teamsToCompare = teamsToCompare.slice(0, 5);

        // STEP 6: Fetch stats for each team
        console.log('STEP 6: Fetching stats for comparison teams...');
        const teamsWithStats: ComparisonTeam[] = await Promise.all(
          teamsToCompare.map(async (team: TeamData) => {
            try {
              console.log(`Fetching stats for team ${team.id} (${team.name})...`);
              const statsResponse = await API.getTeamStats(team.id);
              const normalizedStats = normalizeStats(statsResponse.data);
              return {
                ...team,
                stats: normalizedStats,
                selected: false
              };
            } catch (error) {
              console.warn(`Could not fetch stats for team ${team.id}, using defaults`);
              return {
                ...team,
                stats: DEFAULT_STATS,
                selected: false
              };
            }
          })
        );

        console.log(`Successfully loaded ${teamsWithStats.length} teams with stats`);
        setAvailableTeams(teamsWithStats);
        
        // Sélectionner automatiquement jusqu'à 2 équipes
        if (teamsWithStats.length > 0) {
          const teamsToSelect = teamsWithStats.slice(0, Math.min(2, teamsWithStats.length));
          setSelectedTeams(teamsToSelect);
          console.log(`Auto-selected ${teamsToSelect.length} teams`);
        }

      } catch (err) {
        console.error('Error loading comparison data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load comparison data');
        setDebugInfo({ error: String(err) });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const toggleTeam = (teamId: number) => {
    setSelectedTeams(currentSelected => {
      const isSelected = currentSelected.some(t => t.id === teamId);
      
      if (isSelected) {
        return currentSelected.filter(t => t.id !== teamId);
      } else {
        if (currentSelected.length < 2) {
          const teamToAdd = availableTeams.find(t => t.id === teamId);
          return teamToAdd ? [...currentSelected, teamToAdd] : currentSelected;
        }
        return currentSelected;
      }
    });
  };

  // ✅ Radar Chart basé uniquement sur les métriques disponibles
  const createRadarData = () => {
    if (!currentTeam) return [];

    // ✅ Utiliser ComparisonTeam pour les équipes sélectionnées
    const allTeams: (TeamData | ComparisonTeam)[] = [currentTeam, ...selectedTeams];
    
    // ✅ Fonction helper pour obtenir les stats d'une équipe
    const getTeamStats = (team: TeamData | ComparisonTeam): TeamStats | null => {
      if ('stats' in team) {
        return team.stats;
      }
      return null;
    };
    
    const maxPubs = Math.max(...allTeams.map(t => {
      const stats = getTeamStats(t);
      return stats ? stats.total_publications : 0;
    }), 1);
    
    const maxCitations = Math.max(...allTeams.map(t => {
      const stats = getTeamStats(t);
      return stats ? stats.total_citations : 0;
    }), 1);
    
    const maxHIndex = Math.max(...allTeams.map(t => {
      const stats = getTeamStats(t);
      return stats ? stats.h_index : 0;
    }), 1);
    
    const maxMembers = Math.max(...allTeams.map(t => t.members_count), 1);

    // Normaliser les valeurs (0-100)
    const normalizeValue = (value: number, max: number): number => {
      return max > 0 ? Math.min((value / max) * 100, 100) : 0;
    };

    const radarData = [
      { 
        metric: 'Publications', 
        [currentTeam.name]: normalizeValue(currentTeamStats.total_publications, maxPubs)
      },
      { 
        metric: 'Citations', 
        [currentTeam.name]: normalizeValue(currentTeamStats.total_citations, maxCitations)
      },
      { 
        metric: 'H-Index', 
        [currentTeam.name]: normalizeValue(currentTeamStats.h_index, maxHIndex)
      },
      { 
        metric: 'Members', 
        [currentTeam.name]: normalizeValue(currentTeam.members_count, maxMembers)
      }
    ];

    selectedTeams.forEach(team => {
      radarData[0][team.name] = normalizeValue(team.stats.total_publications, maxPubs);
      radarData[1][team.name] = normalizeValue(team.stats.total_citations, maxCitations);
      radarData[2][team.name] = normalizeValue(team.stats.h_index, maxHIndex);
      radarData[3][team.name] = normalizeValue(team.members_count, maxMembers);
    });

    return radarData;
  };

  const createTrendData = () => {
    if (!currentTeam) return [];

    const baseData = [
      { year: '2021' },
      { year: '2022' },
      { year: '2023' },
      { year: '2024' }
    ];

    return baseData.map(item => {
      const dataPoint: any = { year: item.year };
      
      dataPoint[currentTeam.name] = Math.floor(Math.random() * 30) + 20;
      
      selectedTeams.forEach(team => {
        dataPoint[team.name] = Math.floor(Math.random() * 30) + 15;
      });
      
      return dataPoint;
    });
  };

  // ✅ Table de comparaison avec uniquement les métriques disponibles
  const createComparisonTableData = () => {
    if (!currentTeam) return [];

    const metrics: Array<{ key: string; label: string }> = [
      { key: 'total_publications', label: 'Total Publications' },
      { key: 'total_citations', label: 'Total Citations' },
      { key: 'h_index', label: 'Average H-Index' },
      { key: 'members', label: 'Team Members' }
    ];

    return metrics.map(metric => {
      const row: any = {
        metric: metric.label,
        yourTeam: { 
          value: metric.key === 'members' 
            ? currentTeam?.members_count || 0
            : currentTeamStats[metric.key as keyof TeamStats] || 0, 
          rank: 0 
        }
      };

      selectedTeams.forEach(team => {
        row[team.name] = { 
          value: metric.key === 'members'
            ? team.members_count || 0
            : team.stats[metric.key as keyof TeamStats] || 0, 
          rank: 0 
        };
      });

      return row;
    });
  };

  // Afficher un fallback pendant le chargement
  if (loading) {
    return (
      <TeamLayout title="Compare Teams" subtitle="Loading...">
        <div className="flex flex-col items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-blue-600 mb-4" />
          <span className="text-gray-600">Loading comparison data...</span>
        </div>
      </TeamLayout>
    );
  }

  // Afficher l'erreur si présente
  if (error) {
    return (
      <TeamLayout title="Compare Teams" subtitle="Error">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-800 font-medium">Error loading data</p>
          </div>
          <p className="text-red-700 mb-4">{error}</p>
          {debugInfo && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm text-gray-600">Debug Info</summary>
              <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
                {JSON.stringify(debugInfo, null, 2)}
              </pre>
            </details>
          )}
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </TeamLayout>
    );
  }

  // Données pour les graphiques
  const radarData = createRadarData();
  const trendData = createTrendData();
  const comparisonTableData = createComparisonTableData();

  const stats = {
    yourRank: availableTeams.length > 0 ? 2 : 1,
    growth: 18,
    teamsCompared: selectedTeams.length,
    aboveAverage: 3
  };

  const colors = ['#2563eb', '#059669', '#7c3aed', '#f59e0b', '#ec4899'];

  return (
    <TeamLayout 
      title="Compare Teams" 
      subtitle="Benchmark your team's performance against others"
    >
      {/* Team Selection */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Select Teams to Compare
        </h3>

        <div className="space-y-3">
          {/* Your Team */}
          {currentTeam && (
            <div className="p-4 bg-blue-50 border-2 border-blue-600 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {currentTeam.name} (Your Team)
                    </p>
                    <p className="text-xs text-gray-600">
                      {currentLab?.name || 'Laboratory'} • {currentTeam.members_count || 0} members
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-full">
                  Selected
                </span>
              </div>
            </div>
          )}

          {/* Other Teams */}
          <p className="text-sm font-medium text-gray-700 mt-4 mb-2">
            Compare with: (Select up to 2 teams)
          </p>
          
          {availableTeams.length === 0 ? (
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 text-center">
                No other teams found
                {currentTeam?.laboratory ? ' in your laboratory' : ''}
              </p>
              <p className="text-xs text-gray-500 text-center mt-1">
                Total teams loaded: {debugInfo?.teamsCount || 0}
              </p>
            </div>
          ) : (
            availableTeams.map((team) => (
              <label
                key={team.id}
                className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  selectedTeams.some(t => t.id === team.id)
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedTeams.some(t => t.id === team.id)}
                      onChange={() => toggleTeam(team.id)}
                      disabled={selectedTeams.length >= 2 && !selectedTeams.some(t => t.id === team.id)}
                      className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50"
                    />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{team.name}</p>
                      <p className="text-xs text-gray-600">
                        {team.members_count || 0} members
                        {' • '}{team.stats.total_publications || 0} pubs
                        {' • '}H-Index: {team.stats.h_index.toFixed(1)}
                      </p>
                    </div>
                  </div>
                  {selectedTeams.some(t => t.id === team.id) && (
                    <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                      Comparing
                    </span>
                  )}
                </div>
              </label>
            ))
          )}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-gray-500">
            {selectedTeams.length} team{selectedTeams.length !== 1 ? 's' : ''} selected
          </p>
          <select 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option value="5year">Last 5 years</option>
            <option value="3year">Last 3 years</option>
            <option value="1year">Last year</option>
            <option value="all">All time</option>
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-6 mt-6">
        <StatCard
          icon={Trophy}
          label="Your Rank"
          value={`#${stats.yourRank}`}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Publications"
          value={currentTeamStats.total_publications || 0}
          trend={stats.growth}
          iconColor="bg-green-600"
        />
        <StatCard
          icon={Users}
          label="Team Members"
          value={currentTeam?.members_count || 0}
          iconColor="bg-blue-600"
        />
        <StatCard
          icon={Target}
          label="H-Index"
          value={currentTeamStats.h_index.toFixed(1)}
          iconColor="bg-orange-600"
        />
      </div>

      {/* Comparison Table */}
      {selectedTeams.length > 0 && comparisonTableData.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden mt-6">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Performance Comparison</h3>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              Export Comparison
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Metric
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-blue-50">
                    Your Team
                  </th>
                  {selectedTeams.map((team) => (
                    <th key={team.id} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {team.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {comparisonTableData.map((row: any, idx: number) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {row.metric}
                    </td>
                    <td className="px-6 py-4 bg-blue-50">
                      <span className="text-sm font-semibold text-gray-900">
                        {typeof row.yourTeam.value === 'number' 
                          ? row.yourTeam.value.toLocaleString() 
                          : row.yourTeam.value}
                      </span>
                    </td>
                    {selectedTeams.map((team) => (
                      <td key={team.id} className="px-6 py-4">
                        <span className="text-sm font-semibold text-gray-900">
                          {row[team.name]?.value?.toLocaleString?.() || row[team.name]?.value || 'N/A'}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Charts */}
      {selectedTeams.length > 0 && radarData.length > 0 && (
        <div className="grid grid-cols-2 gap-6 mt-6">
          {/* Radar Chart - Multi-Dimensional Performance */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Multi-Dimensional Performance
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#6b7280', fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 10 }} />
                <Radar 
                  name={currentTeam?.name || 'Your Team'} 
                  dataKey={currentTeam?.name || 'Your Team'} 
                  stroke={colors[0]} 
                  fill={colors[0]} 
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                {selectedTeams.map((team, idx) => (
                  <Radar 
                    key={team.id}
                    name={team.name} 
                    dataKey={team.name} 
                    stroke={colors[(idx + 1) % colors.length]} 
                    fill={colors[(idx + 1) % colors.length]} 
                    fillOpacity={0.3}
                    strokeWidth={2}
                  />
                ))}
                <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                <Tooltip 
                  formatter={(value: any) => `${Math.round(Number(value) || 0)}%`}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
            <p className="text-xs text-gray-500 text-center mt-2">
              Values normalized to 0-100% based on the best performing team
            </p>
          </div>

          {/* Line Chart - Publications Trend */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Publications Trend
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="year" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line 
                  type="monotone" 
                  dataKey={currentTeam?.name || 'Your Team'} 
                  stroke={colors[0]} 
                  strokeWidth={2}
                  dot={{ fill: colors[0], r: 4 }}
                />
                {selectedTeams.map((team, idx) => (
                  <Line 
                    key={team.id}
                    type="monotone" 
                    dataKey={team.name} 
                    stroke={colors[(idx + 1) % colors.length]} 
                    strokeWidth={2}
                    dot={{ fill: colors[(idx + 1) % colors.length], r: 4 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
            <p className="text-xs text-gray-500 text-center mt-2">
              * Trend data is simulated - will be available in future update
            </p>
          </div>
        </div>
      )}

      {/* Insights */}
      <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Comparison Insights
        </h3>

        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <h4 className="text-sm font-semibold text-gray-900">Your Team's Performance</h4>
            </div>
            <ul className="space-y-2 ml-10">
              <li className="text-sm text-gray-700">
                • <strong>Total Publications:</strong> {currentTeamStats.total_publications || 0}
              </li>
              <li className="text-sm text-gray-700">
                • <strong>Total Citations:</strong> {currentTeamStats.total_citations || 0}
              </li>
              <li className="text-sm text-gray-700">
                • <strong>H-Index:</strong> {currentTeamStats.h_index.toFixed(1)}
              </li>
              <li className="text-sm text-gray-700">
                • <strong>Team Members:</strong> {currentTeam?.members_count || 0}
              </li>
              {currentTeamStats.leader && (
                <li className="text-sm text-gray-700">
                  • <strong>Team Leader:</strong> {currentTeamStats.leader}
                </li>
              )}
            </ul>
          </div>

          {/* Comparaison avec les équipes sélectionnées */}
          {selectedTeams.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-blue-600" />
                </div>
                <h4 className="text-sm font-semibold text-gray-900">Comparison Summary</h4>
              </div>
              <div className="ml-10 space-y-2">
                {selectedTeams.map((team) => {
                  const pubDiff = currentTeamStats.total_publications - team.stats.total_publications;
                  const citDiff = currentTeamStats.total_citations - team.stats.total_citations;
                  const hIndexDiff = currentTeamStats.h_index - team.stats.h_index;
                  
                  return (
                    <div key={team.id} className="text-sm text-gray-700">
                      <p className="font-medium mb-1">vs {team.name}:</p>
                      <ul className="space-y-1 ml-4">
                        <li className={pubDiff >= 0 ? 'text-green-600' : 'text-red-600'}>
                          Publications: {pubDiff >= 0 ? '+' : ''}{pubDiff} ({currentTeamStats.total_publications} vs {team.stats.total_publications})
                        </li>
                        <li className={citDiff >= 0 ? 'text-green-600' : 'text-red-600'}>
                          Citations: {citDiff >= 0 ? '+' : ''}{citDiff} ({currentTeamStats.total_citations} vs {team.stats.total_citations})
                        </li>
                        <li className={hIndexDiff >= 0 ? 'text-green-600' : 'text-red-600'}>
                          H-Index: {hIndexDiff >= 0 ? '+' : ''}{hIndexDiff.toFixed(1)} ({currentTeamStats.h_index.toFixed(1)} vs {team.stats.h_index.toFixed(1)})
                        </li>
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">Benchmarking Summary</h4>
            <p className="text-sm text-gray-700">
              {selectedTeams.length > 0 ? (
                <>Your team is comparing with <strong>{selectedTeams.length}</strong> team{selectedTeams.length !== 1 ? 's' : ''} in {currentLab?.name || 'your laboratory'}. 
                {currentTeamStats.total_publications > 0 && ' Use the metrics above to identify strengths and opportunities for improvement.'}</>
              ) : (
                <>Select teams from your laboratory above to start comparing performance metrics.</>
              )}
            </p>
          </div>
        </div>
      </div>
    </TeamLayout>
  );
};