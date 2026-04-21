// components/publications/publicationtimeline.tsx
import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ChevronDown } from 'lucide-react';
import { getMyPublications } from '../../services/api';

interface TimelineData {
  year: string;
  count: number;
}

export const PublicationTimeline: React.FC = () => {
  const [data, setData] = useState<TimelineData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [yearsRange, setYearsRange] = useState(6); // 6 dernières années par défaut
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchTimelineData();
  }, [yearsRange]);

  const fetchTimelineData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les publications
      const response = await getMyPublications();
      const publications = response.data;
      
      // Calculer l'année courante
      const currentYear = new Date().getFullYear();
      const startYear = currentYear - yearsRange + 1;
      
      // Initialiser les compteurs pour chaque année
      const publicationsByYear: { [key: string]: number } = {};
      for (let year = startYear; year <= currentYear; year++) {
        publicationsByYear[year.toString()] = 0;
      }
      
      // Compter les publications par année
      publications.forEach((pub: any) => {
        const year = pub.publication_year?.toString();
        if (year && publicationsByYear.hasOwnProperty(year)) {
          publicationsByYear[year]++;
        }
      });
      
      // Convertir en format pour le graphique
      const chartData = Object.entries(publicationsByYear)
        .map(([year, count]) => ({
          year: year,
          count: count
        }))
        .sort((a, b) => parseInt(a.year) - parseInt(b.year));
      
      setData(chartData);
      
    } catch (err: any) {
      console.error('Error fetching timeline data:', err);
      setError(err.response?.data?.message || 'Failed to load timeline data');
    } finally {
      setLoading(false);
    }
  };

  const handleYearsRangeChange = (years: number) => {
    setYearsRange(years);
    setShowDropdown(false);
  };

  const getYearRangeLabel = () => {
    switch (yearsRange) {
      case 3: return 'Last 3 Years';
      case 5: return 'Last 5 Years';
      case 6: return 'Last 6 Years';
      case 10: return 'Last 10 Years';
      default: return `Last ${yearsRange} Years`;
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Publication Timeline</h3>
        </div>
        <div className="flex items-center justify-center h-[200px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Publication Timeline</h3>
        </div>
        <div className="text-center text-red-500 py-8">
          <p className="text-sm">{error}</p>
          <button 
            onClick={fetchTimelineData}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (data.length === 0 || data.every(d => d.count === 0)) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Publication Timeline</h3>
        </div>
        <div className="text-center text-gray-500 py-8">
          <p className="text-sm">No publications found.</p>
          <p className="text-xs mt-1">Connect your ORCID to see your publication timeline.</p>
        </div>
      </div>
    );
  }

  // Trouver l'année avec le maximum de publications pour la couleur
  const maxCount = Math.max(...data.map(d => d.count));
  const currentYear = new Date().getFullYear().toString();

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Publication Timeline</h3>
        <div className="relative">
          <button 
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-1 text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
          >
            {getYearRangeLabel()} <ChevronDown size={13} className={`transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
          </button>
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-36 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
              {[3, 5, 6, 10].map((years) => (
                <button
                  key={years}
                  onClick={() => handleYearsRangeChange(years)}
                  className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                    yearsRange === years ? 'text-blue-600 font-medium' : 'text-gray-700'
                  }`}
                >
                  Last {years} Years
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} barSize={32}>
          <XAxis
            dataKey="year"
            tick={{ fontSize: 12, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            formatter={(value: any) => {
              if (typeof value === 'number') {
                return [`${value} publication${value > 1 ? 's' : ''}`, 'Publications'];
              }
              return [String(value), 'Publications'];
            }}
            labelFormatter={(label) => `Year ${label}`}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Publications">
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.year === currentYear && entry.count === maxCount ? '#2563eb' : '#bfdbfe'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      
      {/* Résumé des publications */}
      <div className="mt-4 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-500 text-center">
          Total publications in selected period: {data.reduce((sum, d) => sum + d.count, 0)}
        </p>
      </div>
    </div>
  );
};