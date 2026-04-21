// components/collaboration/collabgraph.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Users, Search, X, BarChart3, Network, Eye, EyeOff } from 'lucide-react';
import { getMyPublications } from '../../services/api';

interface Collaborator {
  name: string;
  count: number;
  tier: 'top' | 'high' | 'medium' | 'low';
  color: string;
}

const getTier = (count: number): 'top' | 'high' | 'medium' | 'low' => {
  if (count >= 10) return 'top';
  if (count >= 5) return 'high';
  if (count >= 2) return 'medium';
  return 'low';
};

const getTierColor = (tier: string): string => {
  const colors = {
    'top': '#dc2626',
    'high': '#f97316',
    'medium': '#3b82f6',
    'low': '#94a3b8'
  };
  return colors[tier as keyof typeof colors] || '#94a3b8';
};

const getTierLabel = (tier: string): string => {
  const labels = {
    'top': '10+ publications',
    'high': '5-9 publications',
    'medium': '2-4 publications',
    'low': '1 publication'
  };
  return labels[tier as keyof typeof labels] || 'Unknown';
};

export const CollabGraph: React.FC = () => {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [totalPublications, setTotalPublications] = useState(0);
  const [showNames, setShowNames] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  useEffect(() => {
    fetchCollaborationData();
  }, []);

  const fetchCollaborationData = async () => {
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

      setTotalPublications(publications.length);
      
      const collaborationCount: { [key: string]: number } = {};
      
      publications.forEach((pub: any) => {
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
          
          if (authorName.toLowerCase().includes('nadia') && 
              (authorName.toLowerCase().includes('belas'))) {
            return;
          }
          
          if (!collaborationCount[authorName]) {
            collaborationCount[authorName] = 0;
          }
          collaborationCount[authorName] += 1;
        });
      });
      
      const collabList = Object.entries(collaborationCount)
        .map(([name, count]) => {
          const tier = getTier(count);
          return {
            name,
            count,
            tier,
            color: getTierColor(tier)
          };
        })
        .sort((a, b) => b.count - a.count);
      
      setCollaborators(collabList);
      
      if (collabList.length > 10) {
        setViewMode('list');
      } else {
        setViewMode('graph');
      }
      
    } catch (err: any) {
      console.error('Error:', err);
      setError(err.message || 'Failed to load collaboration data');
    } finally {
      setLoading(false);
    }
  };

  const filteredCollaborators = useMemo(() => {
    return collaborators.filter(c =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [collaborators, searchTerm]);

  const truncateName = (name: string, maxLength: number = 12) => {
    if (name.length <= maxLength) return name;
    return name.substring(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Collaboration Network</h3>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Collaboration Network</h3>
        <div className="text-center text-red-500 py-8">
          <p className="text-sm">{error}</p>
          <button 
            onClick={() => fetchCollaborationData()}
            className="mt-3 px-4 py-2 text-blue-600 hover:text-blue-800 text-sm font-medium border border-blue-600 rounded hover:bg-blue-50 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const totalCollaborators = collaborators.length;
  const isLargeNetwork = totalCollaborators > 10;
  const topCollaborators = collaborators.slice(0, 10);

  // Calcul des positions avec grand espacement
  const getNodePosition = (index: number, total: number, radius: number, count: number) => {
    // Grand rayon de base pour espacement
    const baseRadius = radius;
    // Ajouter un espacement supplémentaire basé sur le nombre de collaborateurs
    const spacing = 180; // Rayon large pour bien espacer
    const angle = (index * 2 * Math.PI) / total;
    // Variation de distance basée sur le nombre de publications (optionnel)
    const variableDistance = spacing + (count * 1.5);
    const x = Math.cos(angle) * variableDistance;
    const y = Math.sin(angle) * variableDistance;
    return { x, y, angle };
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Collaboration Network</h3>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
            {totalCollaborators}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNames(!showNames)}
            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            title={showNames ? "Cacher les noms" : "Afficher les noms"}
          >
            {showNames ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="mb-4 p-3 bg-blue-50 rounded-lg">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-600">Total Publications</p>
            <p className="text-2xl font-bold text-blue-700">{totalPublications}</p>
          </div>
          <div className="w-px h-10 bg-blue-200" />
          <div>
            <p className="text-sm text-gray-600">Unique Collaborators</p>
            <p className="text-2xl font-bold text-blue-700">{totalCollaborators}</p>
          </div>
          <div className="w-px h-10 bg-blue-200" />
          <div>
            <p className="text-sm text-gray-600">Avg Collab per Pub</p>
            <p className="text-2xl font-bold text-blue-700">
              {(totalCollaborators / totalPublications).toFixed(1)}
            </p>
          </div>
        </div>
      </div>

      {/* View Mode Toggle */}
      {isLargeNetwork && (
        <div className="mb-4 flex gap-2 border-b border-gray-200 pb-3">
          <button
            onClick={() => setViewMode('graph')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              viewMode === 'graph'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Network size={16} />
            Top 10 Graph
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              viewMode === 'list'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <BarChart3 size={16} />
            Full List ({totalCollaborators})
          </button>
        </div>
      )}

      {/* GRAPH VIEW */}
      {viewMode === 'graph' && collaborators.length > 0 && (
        <div className="mb-6">
          <div 
            className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden relative"
            style={{ height: 520, background: '#f0f2f5' }}
          >
            <svg width="100%" height="100%" viewBox="0 0 800 520" style={{ background: '#f0f2f5' }}>
              <defs>
                {/* Filtres 3D */}
                <filter id="shadow3D" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="3" dy="5" stdDeviation="4" floodOpacity="0.3"/>
                </filter>
                
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                
                {/* Dégradés 3D pour les boules */}
                <radialGradient id="gradGreen3D" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#86efac"/>
                  <stop offset="30%" stopColor="#22c55e"/>
                  <stop offset="100%" stopColor="#166534"/>
                </radialGradient>
                
                <radialGradient id="gradRed3D" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#fca5a5"/>
                  <stop offset="30%" stopColor="#ef4444"/>
                  <stop offset="100%" stopColor="#991b1b"/>
                </radialGradient>
                
                <radialGradient id="gradOrange3D" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#fdba74"/>
                  <stop offset="30%" stopColor="#f97316"/>
                  <stop offset="100%" stopColor="#9a3412"/>
                </radialGradient>
                
                <radialGradient id="gradBlue3D" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#93c5fd"/>
                  <stop offset="30%" stopColor="#3b82f6"/>
                  <stop offset="100%" stopColor="#1e3a8a"/>
                </radialGradient>
                
                <radialGradient id="gradGray3D" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#cbd5e1"/>
                  <stop offset="30%" stopColor="#94a3b8"/>
                  <stop offset="100%" stopColor="#475569"/>
                </radialGradient>
              </defs>
              
              {/* Centre de la vue */}
              <g transform="translate(400, 260)">
                
                {/* Lignes de connexion */}
                {topCollaborators.map((collab, i) => {
                  const { x, y } = getNodePosition(i, topCollaborators.length, 180, collab.count);
                  const strokeWidth = Math.min(2 + collab.count / 10, 4);
                  
                  return (
                    <g key={`line-${i}`}>
                      {/* Ligne principale */}
                      <line
                        x1={0}
                        y1={0}
                        x2={x}
                        y2={y}
                        stroke="#94a3b8"
                        strokeWidth={strokeWidth}
                        opacity="0.5"
                        strokeDasharray={collab.count > 3 ? "none" : "8,6"}
                      />
                      {/* Effet de brillance */}
                      <line
                        x1={0}
                        y1={0}
                        x2={x}
                        y2={y}
                        stroke="#cbd5e1"
                        strokeWidth={strokeWidth * 0.4}
                        opacity="0.3"
                      />
                    </g>
                  );
                })}
                
                {/* Boule centrale YOU */}
                <g filter="url(#shadow3D)">
                  {/* Ombre portée */}
                  <ellipse cx="8" cy="12" rx="38" ry="30" fill="rgba(0,0,0,0.15)"/>
                  {/* Boule principale */}
                  <circle cx="0" cy="0" r="35" fill="url(#gradGreen3D)" stroke="#15803d" strokeWidth="2.5"/>
                  {/* Highlight 3D */}
                  <circle cx="-12" cy="-12" r="14" fill="white" opacity="0.35"/>
                  <circle cx="-8" cy="-8" r="7" fill="white" opacity="0.55"/>
                  {/* Anneau lumineux */}
                  <circle cx="0" cy="0" r="38" fill="none" stroke="#22c55e" strokeWidth="1.5" opacity="0.4">
                    <animate attributeName="r" from="38" to="48" dur="2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" from="0.5" to="0" dur="2s" repeatCount="indefinite" />
                  </circle>
                </g>
                
                {/* Boules des collaborateurs */}
                {topCollaborators.map((collab, i) => {
                  const { x, y } = getNodePosition(i, topCollaborators.length, 180, collab.count);
                  
                  let nodeSize = 20;
                  if (collab.tier === 'top') nodeSize = 34;
                  else if (collab.tier === 'high') nodeSize = 28;
                  else if (collab.tier === 'medium') nodeSize = 22;
                  else nodeSize = 16;
                  
                  let gradient;
                  if (collab.tier === 'top') gradient = "url(#gradRed3D)";
                  else if (collab.tier === 'high') gradient = "url(#gradOrange3D)";
                  else if (collab.tier === 'medium') gradient = "url(#gradBlue3D)";
                  else gradient = "url(#gradGray3D)";
                  
                  const isHovered = hoveredNode === collab.name;
                  
                  return (
                    <g 
                      key={collab.name}
                      onMouseEnter={() => setHoveredNode(collab.name)}
                      onMouseLeave={() => setHoveredNode(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Ombre portée */}
                      <ellipse cx={x + 5} cy={y + 8} rx={nodeSize * 0.7} ry={nodeSize * 0.5} fill="rgba(0,0,0,0.15)"/>
                      
                      {/* Boule 3D */}
                      <g filter="url(#shadow3D)">
                        <circle
                          cx={x}
                          cy={y}
                          r={nodeSize}
                          fill={gradient}
                          stroke="white"
                          strokeWidth="2.5"
                          className="transition-all duration-300"
                          style={{ transform: isHovered ? 'scale(1.1)' : 'scale(1)' }}
                        />
                        {/* Highlight pour effet 3D */}
                        <circle cx={x - nodeSize * 0.25} cy={y - nodeSize * 0.25} r={nodeSize * 0.3} fill="white" opacity="0.4"/>
                        <circle cx={x - nodeSize * 0.15} cy={y - nodeSize * 0.15} r={nodeSize * 0.15} fill="white" opacity="0.6"/>
                      </g>
                      
                      {/* Compteur à l'intérieur */}
                      {nodeSize >= 22 && (
                        <text x={x} y={y + 2} textAnchor="middle" fill="white" fontSize="12" fontWeight="bold" dominantBaseline="middle">
                          {collab.count}
                        </text>
                      )}
                      
                      {/* Nom du collaborateur */}
                      {showNames && (
                        <g>
                          <rect
                            x={x - truncateName(collab.name, 14).length * 4}
                            y={y + nodeSize + 4}
                            width={truncateName(collab.name, 14).length * 8}
                            height="18"
                            rx="4"
                            fill={isHovered ? collab.color : "rgba(0,0,0,0.75)"}
                          />
                          <text
                            x={x}
                            y={y + nodeSize + 14}
                            textAnchor="middle"
                            fill="white"
                            fontSize="10"
                            fontWeight="500"
                            dominantBaseline="middle"
                          >
                            {truncateName(collab.name, 14)}
                          </text>
                        </g>
                      )}
                      
                      {/* Tooltip au survol */}
                      {isHovered && (
                        <g filter="url(#glow)">
                          <rect
                            x={x - 75}
                            y={y - nodeSize - 35}
                            width="150"
                            height="30"
                            rx="6"
                            fill="rgba(0,0,0,0.9)"
                            stroke={collab.color}
                            strokeWidth="1.5"
                          />
                          <text x={x} y={y - nodeSize - 22} textAnchor="middle" fill="white" fontSize="11" fontWeight="600">
                            {collab.name}
                          </text>
                          <text x={x} y={y - nodeSize - 12} textAnchor="middle" fill={collab.color} fontSize="10">
                            {collab.count} publication{collab.count > 1 ? 's' : ''}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>
          
          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-600 justify-center">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm">
              <div className="w-4 h-4 rounded-full shadow-md" style={{ background: 'radial-gradient(circle at 35% 30%, #86efac, #166534)' }} />
              <span className="text-gray-700">You</span>
            </div>
            {['top', 'high', 'medium', 'low'].map(tier => {
              const tierCollabs = collaborators.filter(c => c.tier === tier);
              return tierCollabs.length > 0 ? (
                <div key={tier} className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm">
                  <div 
                    className="w-4 h-4 rounded-full shadow-md" 
                    style={{ 
                      background: tier === 'top' ? 'radial-gradient(circle at 35% 30%, #fca5a5, #991b1b)' :
                                   tier === 'high' ? 'radial-gradient(circle at 35% 30%, #fdba74, #9a3412)' :
                                   tier === 'medium' ? 'radial-gradient(circle at 35% 30%, #93c5fd, #1e3a8a)' :
                                   'radial-gradient(circle at 35% 30%, #cbd5e1, #475569)'
                    }} 
                  />
                  <span className="text-gray-700">{getTierLabel(tier)}</span>
                  <span className="font-semibold text-gray-900">({tierCollabs.length})</span>
                </div>
              ) : null;
            })}
          </div>
          
          <div className="mt-3 text-center text-xs text-gray-400">
            💡 Passez la souris sur les boules pour plus de détails
          </div>
        </div>
      )}

      {/* LIST VIEW */}
      {viewMode === 'list' && (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredCollaborators.length > 0 ? (
            filteredCollaborators.map((collab, idx) => (
              <div
                key={collab.name}
                className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex-shrink-0">
                    <span className="text-xs font-bold text-gray-500 w-6 text-center">{idx + 1}</span>
                  </div>
                  <div
                    className="w-3 h-3 rounded-full shadow-sm flex-shrink-0"
                    style={{ backgroundColor: collab.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{collab.name}</p>
                    <p className="text-xs text-gray-500">{getTierLabel(collab.tier)}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 flex-shrink-0 ml-2">
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{collab.count}</p>
                    <p className="text-xs text-gray-500">pubs</p>
                  </div>
                  
                  <div className="w-16 h-6 bg-gray-200 rounded overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${(collab.count / (collaborators[0]?.count || 1)) * 100}%`,
                        backgroundColor: collab.color
                      }}
                    />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p className="text-sm">Aucun collaborateur trouvé.</p>
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="mt-6 pt-4 border-t border-gray-100">
        <div className="grid grid-cols-4 gap-4 text-center">
          {[
            { label: '10+', count: collaborators.filter(c => c.tier === 'top').length },
            { label: '5-9', count: collaborators.filter(c => c.tier === 'high').length },
            { label: '2-4', count: collaborators.filter(c => c.tier === 'medium').length },
            { label: '1', count: collaborators.filter(c => c.tier === 'low').length }
          ].map(stat => (
            <div key={stat.label}>
              <p className="text-2xl font-bold text-gray-900">{stat.count}</p>
              <p className="text-xs text-gray-500">pubs {stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CollabGraph;