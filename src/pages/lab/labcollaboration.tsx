// pages/laboratory/LabCollaboration.tsx
import React, { useState, useEffect } from 'react';
import { Layout } from '../../components/layout/layout';
import { Users, Globe, TrendingUp, Network, Search, Loader, AlertCircle } from 'lucide-react';
import { StatCard } from '../../components/common/statcard';
import * as API from '../../services/api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

interface Collaborator {
  id: number;
  name: string;
  institution: string;
  affiliation?: string;
  type: 'internal' | 'external';
  publication_count: number;
  orcid?: string;
  publications?: any[];
}

interface CollaborationData {
  lab_id: number;
  lab_name: string;
  total_collaborators: number;
  internal_collabs: number;
  external_collabs: number;
  total_publications: number;
  countries: number;
  internal_collaborators: Collaborator[];
  external_collaborators: Collaborator[];
  top_collaborators: Collaborator[];
  geographic_distribution: Array<{ name: string; value: number }>;
  timeline: Array<{ year: number; internal: number; external: number }>;
}

const COLORS = ['#2563eb', '#059669', '#7c3aed', '#ea580c', '#f59e0b', '#6b7280', '#ec4899', '#14b8a6', '#8b5cf6', '#ef4444'];

export const LabCollaboration: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [collaborationData, setCollaborationData] = useState<CollaborationData | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'internal' | 'external'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentLabId, setCurrentLabId] = useState<number | null>(null);
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const storedLabId = localStorage.getItem('labId');
        const userStr = localStorage.getItem('user');
        let labId: number | null = null;
        
        if (storedLabId) {
          labId = parseInt(storedLabId, 10);
        } else if (userStr) {
          try {
            const user = JSON.parse(userStr);
            labId = user.lab_id || user.laboratory_id || user.laboratory || user.labId || user.lab;
          } catch (e) {
            console.error('Failed to parse user from localStorage');
          }
        }
        
        if (!labId) {
          setError('No laboratory associated with your account');
          setDebugInfo({ error: 'No lab_id found', storedLabId, userStr });
          setLoading(false);
          return;
        }
        
        setCurrentLabId(labId);
        console.log('=== FETCHING LAB COLLABORATION DATA ===', labId);
        
        const collabResponse = await API.getLaboratoryCollaborations(labId);
        console.log('Collaborations API response:', collabResponse.data);
        
        setDebugInfo({
          labId,
          collaborationData: collabResponse.data,
        });
        
        if (collabResponse.data) {
          setCollaborationData(collabResponse.data);
          console.log('✅ Collaboration data loaded:', collabResponse.data);
        } else {
          setError('No collaboration data available');
        }
      } catch (err) {
        console.error('Error loading collaboration data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load collaboration data');
        setDebugInfo({ 
          error: err instanceof Error ? err.message : String(err),
        });
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  const getFilteredCollaborators = (): Collaborator[] => {
    if (!collaborationData) return [];
    
    let collaborators = collaborationData.top_collaborators || [];
    
    if (filterType !== 'all') {
      collaborators = collaborators.filter(c => c.type === filterType);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      collaborators = collaborators.filter(c => 
        (c.name || '').toLowerCase().includes(query) ||
        (c.institution || '').toLowerCase().includes(query)
      );
    }
    
    return collaborators;
  };

  const getAvatarInitials = (name: string): string => {
    if (!name) return '??';
    return name.split(' ')
      .map(part => part[0] || '')
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getCollaboratorTypeColor = (type: string): string => {
    switch (type) {
      case 'internal':
        return 'bg-gradient-to-br from-blue-500 to-blue-600';
      case 'external':
        return 'bg-gradient-to-br from-green-500 to-green-600';
      default:
        return 'bg-gradient-to-br from-gray-500 to-gray-600';
    }
  };

  const getCollaboratorBadgeColor = (type: string): string => {
    switch (type) {
      case 'internal':
        return 'bg-blue-50 text-blue-600';
      case 'external':
        return 'bg-green-50 text-green-600';
      default:
        return 'bg-gray-50 text-gray-600';
    }
  };

  if (loading) {
    return (
      <Layout title="Lab Collaboration Network" subtitle="Loading...">
        <div className="flex flex-col items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-primary-600 mb-4" />
          <span className="text-gray-600">Loading collaboration data...</span>
        </div>
      </Layout>
    );
  }

  if (error || !collaborationData) {
    return (
      <Layout title="Lab Collaboration Network" subtitle="Error">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-800 font-medium">Error loading data</p>
            <button 
              onClick={() => setShowDebug(!showDebug)}
              className="ml-auto text-sm text-red-600 hover:text-red-800"
            >
              {showDebug ? 'Hide' : 'Show'} Debug
            </button>
          </div>
          <p className="text-red-700 mb-4">{error || 'No collaboration data available'}</p>
          
          {showDebug && debugInfo && (
            <pre className="mt-4 p-3 bg-gray-800 text-green-400 rounded text-xs overflow-auto max-h-96">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
          )}
          
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </Layout>
    );
  }

  const filteredCollaborators = getFilteredCollaborators();
  const stats = collaborationData;
  const totalPublications = stats.total_publications || 0;

  return (
    <div>
      {/* Debug Button (floating) */}
      {debugInfo && (
        <div className="fixed bottom-4 right-4 z-50">
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm shadow-lg hover:bg-gray-900"
          >
            {showDebug ? 'Hide' : 'Show'} Debug
          </button>
          
          {showDebug && (
            <div className="absolute bottom-12 right-0 w-96 max-h-96 overflow-auto bg-gray-800 text-green-400 p-3 rounded-lg text-xs shadow-xl">
              <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
            </div>
          )}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          icon={Users}
          label="Total Collaborators"
          value={stats.total_collaborators || 0}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={Network}
          label="Internal Collabs"
          value={stats.internal_collabs || 0}
          iconColor="bg-blue-600"
        />
        <StatCard
          icon={Globe}
          label="External Collabs"
          value={stats.external_collabs || 0}
          iconColor="bg-green-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Publications"
          value={totalPublications}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={Globe}
          label="Countries"
          value={stats.countries || 0}
          iconColor="bg-orange-600"
        />
      </div>

      {/* Collaboration Timeline - SEUL GRAPHIQUE CONSERVÉ */}
      <div className="mt-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Collaboration Timeline
          </h3>
          {stats.timeline && stats.timeline.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.timeline}>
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
                  dataKey="internal" 
                  stroke="#2563eb" 
                  strokeWidth={2}
                  name="Internal"
                  dot={{ fill: '#2563eb', r: 4 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="external" 
                  stroke="#059669" 
                  strokeWidth={2}
                  name="External"
                  dot={{ fill: '#059669', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              No timeline data available
            </div>
          )}
        </div>
      </div>

      {/* Top Internal vs External Collaborators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Top Internal Collaborators */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Network className="w-5 h-5 text-blue-600" />
            Top Internal Collaborators
            <span className="text-sm font-normal text-gray-500 ml-2">
              (Lab Members)
            </span>
          </h3>
          {stats.internal_collaborators && stats.internal_collaborators.length > 0 ? (
            <div className="space-y-3">
              {stats.internal_collaborators.slice(0, 5).map((collab) => (
                <div key={collab.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center font-semibold text-sm">
                      {getAvatarInitials(collab.name)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{collab.name}</p>
                      <p className="text-xs text-gray-500">{collab.institution}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900">{collab.publication_count}</p>
                    <p className="text-xs text-gray-500">publications</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No internal collaborators found
            </div>
          )}
        </div>

        {/* Top External Collaborators */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-green-600" />
            Top External Collaborators
            <span className="text-sm font-normal text-gray-500 ml-2">
              (Outside Lab)
            </span>
          </h3>
          {stats.external_collaborators && stats.external_collaborators.length > 0 ? (
            <div className="space-y-3">
              {stats.external_collaborators.slice(0, 5).map((collab) => (
                <div key={collab.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-green-600 text-white flex items-center justify-center font-semibold text-sm">
                      {getAvatarInitials(collab.name)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{collab.name}</p>
                      <p className="text-xs text-gray-500">{collab.institution}</p>
                      {collab.affiliation && (
                        <p className="text-xs text-gray-400 truncate max-w-[200px]">{collab.affiliation}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900">{collab.publication_count}</p>
                    <p className="text-xs text-gray-500">publications</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No external collaborators found
            </div>
          )}
        </div>
      </div>

      {/* All Collaborators List */}
      <div className="bg-white rounded-xl shadow-sm mt-6">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              All Collaborators ({filteredCollaborators.length})
            </h3>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search collaborators by name or institution..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              {(['all', 'internal', 'external'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                    filterType === type
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {type} ({type === 'all' 
                    ? stats.total_collaborators || 0
                    : type === 'internal' 
                      ? stats.internal_collabs || 0
                      : stats.external_collabs || 0})
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="divide-y divide-gray-200 max-h-[500px] overflow-y-auto">
          {filteredCollaborators.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-500">
              <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No collaborators found</p>
              <p className="text-sm mt-1">Try adjusting your search or filter</p>
            </div>
          ) : (
            filteredCollaborators.map((collab) => (
              <div key={collab.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full ${getCollaboratorTypeColor(collab.type)} text-white flex items-center justify-center font-semibold`}>
                      {getAvatarInitials(collab.name)}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900">{collab.name}</h4>
                      <p className="text-xs text-gray-600">{collab.institution}</p>
                      {collab.affiliation && collab.type === 'external' && (
                        <p className="text-xs text-gray-400 truncate max-w-md">{collab.affiliation}</p>
                      )}
                      {collab.orcid && (
                        <p className="text-xs text-gray-400">ORCID: {collab.orcid}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">{collab.publication_count}</p>
                      <p className="text-xs text-gray-500">Joint Pubs</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCollaboratorBadgeColor(collab.type)}`}>
                      {collab.type}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Collaboration Summary
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">Total Publications</p>
            <p className="text-2xl font-bold text-gray-900">{totalPublications}</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-500">Internal Rate</p>
            <p className="text-2xl font-bold text-blue-600">
              {stats.total_collaborators > 0 
                ? Math.round((stats.internal_collabs / stats.total_collaborators) * 100) 
                : 0}%
            </p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-gray-500">External Rate</p>
            <p className="text-2xl font-bold text-green-600">
              {stats.total_collaborators > 0 
                ? Math.round((stats.external_collabs / stats.total_collaborators) * 100) 
                : 0}%
            </p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg">
            <p className="text-sm text-gray-500">Countries</p>
            <p className="text-2xl font-bold text-orange-600">{stats.countries || 0}</p>
          </div>
        </div>
      </div>
    </div>
  );
};