import React, { useEffect, useState } from 'react';
import { ExternalLink, BookOpen, Users, ChevronDown, ChevronUp, Quote } from 'lucide-react';
import { getMyPublications, getPublicationCoauthors, getPublicationCitations } from '../../services/api';

type Keyword = {
  id: number;
  label: string;
};

type Journal = {
  id: number;
  name: string;
  impact_factor?: number;
  issn?: string;
};

type CoAuthor = {
  id: number;
  author_name: string;
  author_orcid?: string;
  author_order: number;
  contribution_type: number;
  affiliation_at_time?: string;
};

type Citation = {
  id: number;
  citing_publication?: {
    id: number;
    title: string;
    publication_year: number;
  };
  citation_date?: string;
};

type Publication = {
  id: string;
  title: string;
  abstract?: string;
  publication_year: number;
  doi?: string;
  journal: Journal | string | null;
  citation_count: number;
  altmetric_score?: number;
  type: string;
  keywords?: Keyword[];
  is_validated: boolean;
  coauthors?: CoAuthor[];
};

interface PublicationsTableProps {
  limit?: number;
}

export const PublicationsTable: React.FC<PublicationsTableProps> = ({ limit }) => {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [allPublicationsCount, setAllPublicationsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [coauthorsMap, setCoauthorsMap] = useState<Map<string, CoAuthor[]>>(new Map());
  const [citationsMap, setCitationsMap] = useState<Map<string, Citation[]>>(new Map());
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set());

  // 📚 LOAD PUBLICATIONS
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getMyPublications();
        
        console.log('API Response:', res.data);
        
        // Vérifier si la réponse est un tableau
        let publicationsData = Array.isArray(res.data) ? res.data : [];
        
        // Sauvegarder le nombre total de publications
        setAllPublicationsCount(publicationsData.length);
        
        // Traiter les données
        let processedPubs = publicationsData.map((pub: any) => ({
          ...pub,
          journal: pub.journal && typeof pub.journal === 'object' 
            ? pub.journal 
            : pub.journal || null,
          coauthors: pub.coauthors || [],
          keywords: pub.keywords || [],
          citation_count: pub.citation_count || 0,
          altmetric_score: pub.altmetric_score || 0,
        }));
        
        // Appliquer la limite si spécifiée
        if (limit && limit > 0) {
          processedPubs = processedPubs.slice(0, limit);
        }
        
        console.log('Processed publications:', processedPubs);
        setPublications(processedPubs);
        
      } catch (err: any) {
        console.error("Error loading publications", err);
        setError(err.response?.data?.message || err.message || "Erreur lors du chargement des publications");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [limit]);

  // Charger les détails d'une publication spécifique
  const loadPublicationDetails = async (pubId: string) => {
    if (coauthorsMap.has(pubId) && citationsMap.has(pubId)) {
      toggleExpand(pubId);
      return;
    }

    setLoadingDetails(prev => new Set(prev).add(pubId));
    
    try {
      const [coauthorsRes, citationsRes] = await Promise.all([
        getPublicationCoauthors(pubId),
        getPublicationCitations(pubId)
      ]);
      
      setCoauthorsMap(prev => new Map(prev).set(pubId, coauthorsRes.data || []));
      setCitationsMap(prev => new Map(prev).set(pubId, citationsRes.data || []));
      toggleExpand(pubId);
    } catch (err) {
      console.error(`Error loading details for publication ${pubId}`, err);
    } finally {
      setLoadingDetails(prev => {
        const newSet = new Set(prev);
        newSet.delete(pubId);
        return newSet;
      });
    }
  };

  const toggleExpand = (pubId: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(pubId)) {
        newSet.delete(pubId);
      } else {
        newSet.add(pubId);
      }
      return newSet;
    });
  };

  const getJournalName = (journal: Journal | string | null): string => {
    if (!journal) return '—';
    if (typeof journal === 'object') return journal.name;
    return journal;
  };

  const getImpactFactor = (journal: Journal | string | null): number | null => {
    if (journal && typeof journal === 'object' && journal.impact_factor) {
      return journal.impact_factor;
    }
    return null;
  };

  const getContributionLabel = (type: number): string => {
    const labels: Record<number, string> = {
      1: '1er auteur',
      2: '2ème auteur',
      3: '3ème auteur',
      4: 'Correspondant',
      5: 'Co-auteur'
    };
    return labels[type] || 'Co-auteur';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-12 text-center">
        <div className="text-red-600 mb-4">
          <BookOpen className="w-16 h-16 text-red-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Erreur</h3>
          <p className="text-gray-500">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (publications.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-12 text-center">
        <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune publication</h3>
        <p className="text-gray-500">
          Synchronisez votre compte ORCID pour importer vos publications.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-white">
        <h3 className="text-lg font-semibold text-gray-900">
          Mes Publications {limit && limit > 0 && allPublicationsCount > 0 ? `${limit}/${allPublicationsCount}` : `(${publications.length})`}
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          {publications.filter(p => p.is_validated).length} validées
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Titre
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Année
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Journal / IF
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Co-auteurs
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {publications.map((pub) => {
              const isExpanded = expandedRows.has(pub.id);
              const isLoadingDetails = loadingDetails.has(pub.id);
              const coauthors = coauthorsMap.get(pub.id) || pub.coauthors || [];
              const citations = citationsMap.get(pub.id) || [];
              const journalName = getJournalName(pub.journal);
              const impactFactor = getImpactFactor(pub.journal);

              return (
                <React.Fragment key={pub.id}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    {/* TITLE */}
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {pub.title}
                      </div>
                      {pub.doi && (
                        <a
                          href={`https://doi.org/${pub.doi}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:text-blue-800 mt-1 inline-block"
                        >
                          DOI: {pub.doi}
                        </a>
                      )}
                    </td>

                    {/* YEAR */}
                    <td className="px-6 py-4 text-sm text-gray-700 whitespace-nowrap">
                      {pub.publication_year}
                    </td>

                    {/* JOURNAL */}
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {journalName !== '—' ? journalName : '—'}
                      </div>
                      {impactFactor && (
                        <div className="text-xs text-gray-500 mt-1">
                          IF: {impactFactor.toFixed(3)}
                        </div>
                      )}
                    </td>

                    {/* COAUTHORS */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {coauthors.length > 0 ? (
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4 text-gray-400" />
                          <span>{coauthors.length} co-auteur{coauthors.length > 1 ? 's' : ''}</span>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">Auteur unique</span>
                      )}
                    </td>

                    {/* ACTION */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => loadPublicationDetails(pub.id)}
                          className="text-blue-600 hover:text-blue-800 p-1 rounded hover:bg-blue-50 transition-colors"
                          title={isExpanded ? "Masquer les détails" : "Voir les détails"}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                        {pub.doi && (
                          <a
                            href={`https://doi.org/${pub.doi}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-400 hover:text-blue-600 p-1 rounded hover:bg-gray-100 transition-colors"
                            title="Ouvrir dans DOI.org"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* EXPANDED ROW - DETAILS */}
                  {isExpanded && (
                    <tr className="bg-gray-50">
                      <td colSpan={5} className="px-6 py-4">
                        {isLoadingDetails ? (
                          <div className="flex justify-center py-4">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {/* ABSTRACT */}
                            {pub.abstract && (
                              <div>
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">Résumé</h4>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                  {pub.abstract}
                                </p>
                              </div>
                            )}

                            {/* KEYWORDS */}
                            {pub.keywords && pub.keywords.length > 0 && (
                              <div>
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">Mots-clés</h4>
                                <div className="flex flex-wrap gap-2">
                                  {pub.keywords.map((kw) => (
                                    <span
                                      key={kw.id}
                                      className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full"
                                    >
                                      {kw.label}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* COAUTHORS DETAILS */}
                            {coauthors.length > 0 && (
                              <div>
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                  Co-auteurs ({coauthors.length})
                                </h4>
                                <div className="space-y-2">
                                  {coauthors
                                    .sort((a, b) => a.author_order - b.author_order)
                                    .map((ca) => (
                                      <div key={ca.id} className="text-sm border-l-2 border-blue-300 pl-3">
                                        <div className="font-medium text-gray-900">
                                          {ca.author_name}
                                          <span className="ml-2 text-xs text-gray-500">
                                            ({getContributionLabel(ca.contribution_type)})
                                          </span>
                                        </div>
                                        {ca.author_orcid && (
                                          <a
                                            href={`https://orcid.org/${ca.author_orcid}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-600 hover:underline"
                                          >
                                            ORCID: {ca.author_orcid}
                                          </a>
                                        )}
                                        {ca.affiliation_at_time && (
                                          <div className="text-xs text-gray-500 mt-1">
                                            Affiliation: {ca.affiliation_at_time}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                </div>
                              </div>
                            )}

                            {/* CITATIONS DETAILS */}
                            {citations.length > 0 && (
                              <div>
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                  Publications qui citent ce travail ({citations.length})
                                </h4>
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                  {citations.slice(0, 10).map((citation) => (
                                    <div key={citation.id} className="text-sm border-l-2 border-gray-300 pl-3">
                                      <p className="text-gray-700">
                                        {citation.citing_publication?.title || 'Publication inconnue'}
                                      </p>
                                      {citation.citation_date && (
                                        <p className="text-xs text-gray-500 mt-1">
                                          {new Date(citation.citation_date).getFullYear()}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                  {citations.length > 10 && (
                                    <p className="text-xs text-gray-500 italic">
                                      + {citations.length - 10} autres citations
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* METRICS */}
                            {pub.altmetric_score !== undefined && pub.altmetric_score > 0 && (
                              <div className="pt-2 border-t border-gray-200">
                                <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-50 rounded-full">
                                  <span className="text-xs font-medium text-green-700">
                                    Altmetric Score: {pub.altmetric_score}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                       </td>
                     </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};