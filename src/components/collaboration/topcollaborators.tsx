// components/collaboration/topcollaborators.tsx
import React, { useState, useEffect } from 'react';
import { getMyPublications } from '../../services/api';
import { Users } from 'lucide-react';

interface Collaborator {
  name: string;
  papers: number;
  color: string;
  tier: 'top' | 'high' | 'medium' | 'low';
  collaborations: number;
  firstCollaboration?: number;
  lastCollaboration?: number;
}

const colors = {
  top: '#6366f1',      // Indigo pour top (10+)
  high: '#8b5cf6',     // Violet pour high (5-9)
  medium: '#64748b',   // Gris pour medium (2-4)
  low: '#94a3b8'       // Gris clair pour low (1)
};

const getTier = (count: number): 'top' | 'high' | 'medium' | 'low' => {
  if (count >= 10) return 'top';
  if (count >= 5) return 'high';
  if (count >= 2) return 'medium';
  return 'low';
};

const getTierLabel = (tier: string): string => {
  const labels = {
    top: '10+ collaborations',
    high: '5-9 collaborations',
    medium: '2-4 collaborations',
    low: '1 collaboration'
  };
  return labels[tier as keyof typeof labels] || '1 collaboration';
};

export const TopCollaborators: React.FC = () => {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCollaborators();
  }, []);

  const fetchCollaborators = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const pubsResponse = await getMyPublications();
      let publications = pubsResponse.data;
      
      if (publications && publications.results) {
        publications = publications.results;
      }
      
      if (!Array.isArray(publications)) {
        throw new Error('Invalid data format');
      }

      console.log(`📊 Publications pour top collaborateurs: ${publications.length}`);

      // Compter les collaborations par auteur
      const collaborationCount: { [key: string]: { count: number; years: number[] } } = {};

      publications.forEach((pub: any) => {
        const year = pub.publication_year;
        if (!year) return;

        let coauthors: any[] = [];
        
        if (pub.coauthors && Array.isArray(pub.coauthors)) {
          coauthors = pub.coauthors;
        } else if (pub.authors && Array.isArray(pub.authors)) {
          coauthors = pub.authors;
        } else if (pub.author_names && Array.isArray(pub.author_names)) {
          coauthors = pub.author_names.map((name: string) => ({ author_name: name }));
        } else if (pub.AU) {
          coauthors = pub.AU.split(';').map((name: string) => ({ author_name: name.trim() }));
        }

        coauthors.forEach((author: any) => {
          const authorName = author.author_name || author.name || author;
          if (!authorName || authorName === 'Unknown') return;
          
          // Exclure l'utilisateur lui-même
          if (authorName.toLowerCase().includes('nadia') && 
              (authorName.toLowerCase().includes('belas') || authorName.toLowerCase().includes('belas'))) {
            return;
          }

          if (!collaborationCount[authorName]) {
            collaborationCount[authorName] = { count: 0, years: [] };
          }
          collaborationCount[authorName].count += 1;
          collaborationCount[authorName].years.push(year);
        });
      });

      // Créer la liste et trier - prendre seulement les TOP 5
      const collabList = Object.entries(collaborationCount)
        .map(([name, data]) => {
          const tier = getTier(data.count);
          return {
            name,
            papers: data.count,
            color: colors[tier],
            tier,
            collaborations: data.count,
            firstCollaboration: Math.min(...data.years),
            lastCollaboration: Math.max(...data.years)
          };
        })
        .sort((a, b) => b.papers - a.papers)
        .slice(0, 5); // ✅ Garder seulement les 5 premiers

      setCollaborators(collabList);

    } catch (err: any) {
      console.error('Error fetching collaborators:', err);
      setError(err.message || 'Failed to load collaborators');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-indigo-50 rounded-lg">
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <h3 className="text-sm font-semibold text-gray-900">Top Collaborators</h3>
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-indigo-600 ml-auto"></div>
        </div>
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-gray-200" />
              <div className="flex-1">
                <div className="h-3 bg-gray-200 rounded w-32 mb-1" />
                <div className="h-1.5 bg-gray-200 rounded w-full" />
              </div>
              <div className="w-12 h-3 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-indigo-50 rounded-lg">
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <h3 className="text-sm font-semibold text-gray-900">Top Collaborators</h3>
        </div>
        <div className="text-center text-red-500 py-4">
          <p className="text-xs">{error}</p>
          <button 
            onClick={fetchCollaborators}
            className="mt-2 text-indigo-600 hover:text-indigo-800 text-xs font-medium"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (collaborators.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-indigo-50 rounded-lg">
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <h3 className="text-sm font-semibold text-gray-900">Top Collaborators</h3>
        </div>
        <div className="text-center text-gray-400 py-6">
          <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">No collaborators yet</p>
          <p className="text-xs mt-1">Connect your ORCID to see your network</p>
        </div>
      </div>
    );
  }

  const maxPapers = collaborators[0]?.papers || 1;

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 bg-indigo-50 rounded-lg">
          <Users className="w-4 h-4 text-indigo-600" />
        </div>
        <h3 className="text-sm font-semibold text-gray-900">Top Collaborators</h3>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-3 gap-2 mb-4 pb-3 border-b border-gray-100">
        <div className="text-center">
          <p className="text-lg font-bold text-gray-800">{collaborators.length}</p>
          <p className="text-[10px] text-gray-400">Top 5</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-indigo-600">
            {collaborators.filter(c => c.tier === 'top').length}
          </p>
          <p className="text-[10px] text-gray-400">10+ collab</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-purple-600">
            {collaborators.filter(c => c.tier === 'high').length}
          </p>
          <p className="text-[10px] text-gray-400">5-9 collab</p>
        </div>
      </div>

      {/* Collaborators list - TOP 5 only */}
      <div className="space-y-3">
        {collaborators.map((collab, idx) => (
          <div 
            key={collab.name} 
            className="flex items-center gap-3 group hover:bg-gray-50 p-1 rounded-lg transition-colors"
          >
            {/* Rank badge */}
            <div className="flex-shrink-0 w-5 text-center">
              <span className="text-[10px] font-bold text-gray-400">#{idx + 1}</span>
            </div>

            {/* Avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-sm"
              style={{ backgroundColor: collab.color }}
            >
              {collab.name.charAt(0).toUpperCase()}
            </div>
            
            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-gray-800 truncate" title={collab.name}>
                  {collab.name}
                </p>
                <span className="text-[11px] font-semibold text-gray-600 flex-shrink-0 ml-2">
                  {collab.papers}
                </span>
              </div>
              
              {/* Progress bar */}
              <div className="w-full h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ 
                    width: `${(collab.papers / maxPapers) * 100}%`, 
                    backgroundColor: collab.color 
                  }}
                />
              </div>
              
              {/* Tier label */}
              <p className="text-[9px] text-gray-400 mt-0.5">
                {getTierLabel(collab.tier)}
                {collab.firstCollaboration && collab.firstCollaboration !== collab.lastCollaboration && (
                  <span className="ml-1">
                    • {collab.firstCollaboration}–{collab.lastCollaboration}
                  </span>
                )}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer insight */}
      {collaborators.length > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-gray-500">🤝 Most frequent collaborator</span>
            <span className="font-medium text-indigo-600 truncate max-w-[150px]">
              {collaborators[0]?.name}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TopCollaborators;