// components/dashboard/researchcommunities.tsx
import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { Hash, TrendingUp } from 'lucide-react';

interface Keyword {
  ID: number;
  label: string;
  pub_count: number;
}

export const ResearchCommunities: React.FC = () => {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetchTopKeywords();
  }, []);

  const fetchTopKeywords = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les top 20 mots-clés les plus utilisés
      const response = await API.get('/keywords/top/?n=30');
      const data = response.data;
      
      setKeywords(data);
      
    } catch (err: any) {
      console.error('Error fetching keywords:', err);
      setError(err.response?.data?.message || 'Failed to load research communities');
      
      // Fallback avec données simulées
      const fallbackKeywords = [
        { ID: 1, label: 'Artificial Intelligence', pub_count: 45 },
        { ID: 2, label: 'Machine Learning', pub_count: 38 },
        { ID: 3, label: 'Materials Science', pub_count: 32 },
        { ID: 4, label: 'Civil Engineering', pub_count: 28 },
        { ID: 5, label: 'Concrete Technology', pub_count: 25 },
        { ID: 6, label: 'Sustainable Development', pub_count: 22 },
        { ID: 7, label: 'Computer Vision', pub_count: 18 },
        { ID: 8, label: 'Data Mining', pub_count: 15 },
      ];
      setKeywords(fallbackKeywords);
      
    } finally {
      setLoading(false);
    }
  };

  // Générer une couleur basée sur le mot-clé (hash)
  const getColor = (label: string): string => {
    const colors = [
      '#3b82f6', '#22c55e', '#a855f7', '#f97316', '#ef4444',
      '#06b6d4', '#ec4899', '#84cc16', '#eab308', '#6366f1'
    ];
    let hash = 0;
    for (let i = 0; i < label.length; i++) {
      hash = ((hash << 5) - hash) + label.charCodeAt(i);
      hash |= 0;
    }
    return colors[Math.abs(hash) % colors.length];
  };

  // Fonction pour obtenir l'opacité de fond basée sur le nombre de publications
  const getOpacity = (pubCount: number, maxCount: number): string => {
    const opacity = 0.1 + (pubCount / maxCount) * 0.3;
    return `${Math.min(opacity, 0.4)}`;
  };

  const displayedKeywords = showAll ? keywords : keywords.slice(0, 12);
  const maxPubCount = keywords[0]?.pub_count || 1;

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-purple-50 rounded-lg">
            <Hash className="w-4 h-4 text-purple-600" />
          </div>
          <h3 className="text-sm font-semibold text-gray-900">Research Communities</h3>
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-600 ml-auto"></div>
        </div>
        <div className="flex flex-wrap gap-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-6 w-20 bg-gray-200 rounded-full animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error && keywords.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-purple-50 rounded-lg">
            <Hash className="w-4 h-4 text-purple-600" />
          </div>
          <h3 className="text-sm font-semibold text-gray-900">Research Communities</h3>
        </div>
        <div className="text-center text-red-500 py-2">
          <p className="text-xs">{error}</p>
          <button 
            onClick={fetchTopKeywords}
            className="mt-1 text-purple-600 hover:text-purple-700 text-xs"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-purple-50 rounded-lg">
            <Hash className="w-4 h-4 text-purple-600" />
          </div>
          <h3 className="text-sm font-semibold text-gray-900">Research Communities</h3>
          <span className="text-xs bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded-full">
            {keywords.length}
          </span>
        </div>
        {keywords.length > 12 && (
          <button 
            onClick={() => setShowAll(!showAll)}
            className="text-[10px] text-purple-600 hover:text-purple-700 font-medium"
          >
            {showAll ? 'Show Less' : `+${keywords.length - 12} more`}
          </button>
        )}
      </div>

      {/* Tags Cloud */}
      <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
        {displayedKeywords.map((kw) => {
          const color = getColor(kw.label);
          const bgOpacity = getOpacity(kw.pub_count, maxPubCount);
          
          return (
            <span
              key={kw.ID}
              className="text-xs font-medium px-3 py-1 rounded-full cursor-pointer hover:scale-105 transition-all duration-200"
              style={{
                backgroundColor: `${color}${Math.floor(parseFloat(bgOpacity) * 100).toString(16)}`,
                color: color,
                border: `1px solid ${color}30`
              }}
              title={`${kw.pub_count} publication${kw.pub_count > 1 ? 's' : ''}`}
            >
              {kw.label}
            </span>
          );
        })}
      </div>

      {/* Footer insight */}
      {keywords.length > 0 && (
        <div className="mt-3 pt-2 border-t border-gray-100">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-gray-500">📊 Most frequent</span>
            <span className="font-medium text-purple-600 truncate max-w-[180px]">
              {keywords[0]?.label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResearchCommunities;