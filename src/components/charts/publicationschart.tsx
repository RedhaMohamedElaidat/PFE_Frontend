// components/PublicationsChart.tsx
import React, { useState, useEffect } from 'react';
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
import { getMyPublications } from '../../services/api';

interface ChartData {
  year: string;
  publications: number;
}

export const PublicationsChart: React.FC = () => {
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPublicationsByYear();
  }, []);

  const fetchPublicationsByYear = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les publications du chercheur connecté
      const response = await getMyPublications();
      const publications = response.data;
      
      // Grouper les publications par année
      const publicationsByYear: { [key: string]: number } = {};
      
      publications.forEach((pub: any) => {
        const year = pub.publication_year?.toString() || 'Unknown';
        publicationsByYear[year] = (publicationsByYear[year] || 0) + 1;
      });
      
      // Convertir en format pour le graphique
      const chartData = Object.entries(publicationsByYear)
        .map(([year, count]) => ({
          year: year,
          publications: count
        }))
        .sort((a, b) => parseInt(a.year) - parseInt(b.year));
      
      setData(chartData);
      
    } catch (err: any) {
      console.error('Error fetching publications:', err);
      setError(err.response?.data?.message || 'Failed to load publications');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Publications per Year
        </h3>
        <div className="flex items-center justify-center h-[300px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Publications per Year
        </h3>
        <div className="text-center text-red-500 py-8">
          <p>{error}</p>
          <button 
            onClick={fetchPublicationsByYear}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Publications per Year
        </h3>
        <div className="text-center text-gray-500 py-8">
          <p>Aucune publication trouvée.</p>
          <p className="text-sm mt-1">
            Connectez votre ORCID pour importer vos publications.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Publications per Year
      </h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="year" 
            stroke="#9ca3af"
            style={{ fontSize: '12px' }}
          />
          <YAxis 
            stroke="#9ca3af"
            style={{ fontSize: '12px' }}
          />
          <Tooltip 
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '12px'
            }}
            // ✅ CORRECTION : formatter avec vérification du type
            formatter={(value: any) => {
              if (typeof value === 'number') {
                return [`${value} publications`, 'Publications'];
              }
              return [String(value), 'Publications'];
            }}
            labelFormatter={(label: any) => `Année ${label}`}
          />
          <Legend 
            wrapperStyle={{ fontSize: '12px' }}
          />
          <Line 
            type="monotone" 
            dataKey="publications" 
            stroke="#2563eb" 
            strokeWidth={2}
            dot={{ fill: '#2563eb', r: 4 }}
            activeDot={{ r: 6 }}
            name="Publications"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};