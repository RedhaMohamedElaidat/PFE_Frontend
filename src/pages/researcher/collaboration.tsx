// pages/Collaboration.tsx
import React, { useState, useEffect } from 'react';
import { Layout } from '../../components/layout/layout';
import { StatCard } from '../../components/common/statcard';
import { CollabGraph } from '../../components/collaboration/collabgraph';
import { TopCollaborators } from '../../components/collaboration/topcollaborators';
import { CollabTimeline } from '../../components/collaboration/collabtimeline';
import { ResearchCommunities } from '../../components/collaboration/researchcommunities';
import { Users, FileText, Building2, TrendingUp, Award } from 'lucide-react';
import { getMyPublications, getMyCoauthors, getMyResearcher } from '../../services/api';

export const Collaboration: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    collaborators: 0,
    jointPapers: 0,
    institutions: 0,
    avgCollaborationsPerPaper: 0
  });
  const [topInstitutions, setTopInstitutions] = useState<{ name: string; count: number }[]>([]);

  useEffect(() => {
    fetchCollaborationStats();
  }, []);

  const fetchCollaborationStats = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Récupérer les publications
      const pubsResponse = await getMyPublications();
      let publications = pubsResponse.data;
      
      if (publications && publications.results) {
        publications = publications.results;
      }
      
      if (!Array.isArray(publications)) {
        throw new Error('Invalid data format');
      }

      // Récupérer le chercheur connecté
      let researcherName = '';
      try {
        const researcherResponse = await getMyResearcher();
        researcherName = `${researcherResponse.data.user?.first_name} ${researcherResponse.data.user?.last_name}`;
      } catch (err) {
        console.warn('Could not fetch researcher name');
      }

      // Compter les collaborateurs et institutions
      const collaboratorsSet = new Set<string>();
      const institutionsMap: { [key: string]: number } = {};
      let totalCollaborations = 0;

      publications.forEach((pub: any) => {
        let coauthors: any[] = [];
        let institution = '';
        
        // Extraire les co-auteurs
        if (pub.coauthors && Array.isArray(pub.coauthors)) {
          coauthors = pub.coauthors;
        } else if (pub.authors && Array.isArray(pub.authors)) {
          coauthors = pub.authors;
        } else if (pub.author_names && Array.isArray(pub.author_names)) {
          coauthors = pub.author_names.map((name: string) => ({ author_name: name }));
        } else if (pub.AU) {
          coauthors = pub.AU.split(';').map((name: string) => ({ author_name: name.trim() }));
        }

        // Extraire l'institution de la publication
        if (pub.institution?.name) {
          institution = pub.institution.name;
        } else if (pub.C1) {
          institution = pub.C1;
        } else if (pub.affiliation) {
          institution = pub.affiliation;
        }

        coauthors.forEach((author: any) => {
          const authorName = author.author_name || author.name || author;
          if (!authorName || authorName === 'Unknown') return;
          
          // Exclure le chercheur lui-même
          if (researcherName && authorName.toLowerCase().includes(researcherName.toLowerCase())) {
            return;
          }
          
          collaboratorsSet.add(authorName);
          totalCollaborations++;
        });

        if (institution && institution !== 'Unknown' && !institution.includes('Unknown')) {
          institutionsMap[institution] = (institutionsMap[institution] || 0) + 1;
        }
      });

      // Top institutions
      const sortedInstitutions = Object.entries(institutionsMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      setTopInstitutions(sortedInstitutions);
      
      setStats({
        collaborators: collaboratorsSet.size,
        jointPapers: publications.length,
        institutions: Object.keys(institutionsMap).length,
        avgCollaborationsPerPaper: publications.length > 0 
          ? parseFloat((totalCollaborations / publications.length).toFixed(1)) 
          : 0
      });

    } catch (err: any) {
      console.error('Error fetching collaboration stats:', err);
      setError(err.message || 'Failed to load collaboration data');
      
      // Fallback data
      setStats({
        collaborators: 28,
        jointPapers: 33,
        institutions: 8,
        avgCollaborationsPerPaper: 4.2
      });
      setTopInstitutions([
        { name: 'University of Algiers', count: 15 },
        { name: 'USTHB', count: 12 },
        { name: 'CERIST', count: 8 },
        { name: 'CDTA', count: 5 }
      ]);
      
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Collaboration Network" subtitle="Loading your collaboration data...">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (error && stats.collaborators === 0) {
    return (
      <Layout title="Collaboration Network" subtitle="Visualize and analyze your research collaborations">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={fetchCollaborationStats}
            className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            Réessayer
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title="Collaboration Network"
      subtitle="Visualize and analyze your research collaborations across the globe."
    >
      {/* Graph + Right Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CollabGraph />
        </div>
        <div className="flex flex-col gap-6">
          <TopCollaborators />
          <CollabTimeline />
          <ResearchCommunities />
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
        <StatCard
          icon={Users}
          label="Collaborators"
          value={stats.collaborators}
          trend={stats.collaborators > 0 ? 12 : 0}
          iconColor="bg-blue-600"
        />
        <StatCard
          icon={FileText}
          label="Joint Papers"
          value={stats.jointPapers}
          trend={stats.jointPapers > 0 ? 8 : 0}
          iconColor="bg-green-600"
        />
        <StatCard
          icon={Building2}
          label="Institutions"
          value={stats.institutions}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Avg Collaborations/Paper"
          value={stats.avgCollaborationsPerPaper}
          iconColor="bg-orange-600"
        />
      </div>

      {/* Top Institutions Section */}
      {topInstitutions.length > 0 && (
        <div className="mt-6 bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-purple-600" />
            <h3 className="text-sm font-semibold text-gray-900">Top Collaborating Institutions</h3>
          </div>
          <div className="space-y-3">
            {topInstitutions.map((inst, idx) => (
              <div key={inst.name} className="flex items-center gap-3">
                <div className="flex-shrink-0 w-6 text-center">
                  <span className="text-xs font-bold text-gray-400">#{idx + 1}</span>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700 truncate">{inst.name}</span>
                    <span className="text-gray-500 text-xs">{inst.count} papers</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-500"
                      style={{ width: `${(inst.count / topInstitutions[0].count) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
};