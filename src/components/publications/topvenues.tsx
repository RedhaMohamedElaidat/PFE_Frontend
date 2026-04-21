import { useEffect, useState } from 'react';
import { getMyPublications } from '../../services/api';

interface Journal {
  name: string;
  count: number;
  citations: number;
  impactFactor: number;
  avgImpactFactor: number;
  publications: Publication[];
}

interface Publication {
  id: number;
  title: string;
  citation_count: number;
  journal_detail?: {
    name: string;
    impact_factor: number;
  };
}

const getColorByImpactFactor = (impact: number): string => {
  if (impact >= 5) return '#dc2626'; // red
  if (impact >= 2) return '#f97316'; // orange
  if (impact >= 1) return '#8b5cf6'; // purple
  return '#6b7280'; // gray
};

export default function TopVenue() {
  const [journals, setJournals] = useState<Journal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const fetchAndGroupPublications = async () => {
      try {
        const response = await getMyPublications();
        const publications: Publication[] = response.data;

        // Group by journal
        const journalMap: Record<string, Journal> = {};
        publications.forEach((pub: Publication) => {
          const journalName = pub.journal_detail?.name || 'Unknown Journal';

          if (!journalMap[journalName]) {
            journalMap[journalName] = {
              name: journalName,
              count: 0,
              citations: 0,
              impactFactor: 0,
              avgImpactFactor: 0,
              publications: [],
            };
          }

          journalMap[journalName].count += 1;
          journalMap[journalName].citations += pub.citation_count || 0;
          journalMap[journalName].publications.push(pub);
          journalMap[journalName].impactFactor += pub.journal_detail?.impact_factor || 0;
        });

        // Calculate average impact factor per journal
        Object.keys(journalMap).forEach((key) => {
          journalMap[key].avgImpactFactor = journalMap[key].impactFactor / journalMap[key].count;
        });

        // Sort by avgImpactFactor descending (for top 5)
        const sortedJournals = Object.values(journalMap).sort(
          (a: Journal, b: Journal) => b.avgImpactFactor - a.avgImpactFactor
        );

        setJournals(sortedJournals);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching publications:', err);
        setError('Impossible de charger les publications.');
        setLoading(false);
      }
    };

    fetchAndGroupPublications();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <p className="text-slate-500">Chargement...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  if (journals.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Publication Venues</h3>
        <p className="text-slate-500">
          Aucune publication trouvée. Connectez votre ORCID pour voir vos journaux.
        </p>
      </div>
    );
  }

  const displayedJournals = showAll ? journals : journals.slice(0, 5);
  const hasMore = journals.length > 5;

  // Find max impact to scale progress bars
  const maxImpact = Math.max(...journals.map((j) => j.avgImpactFactor), 10);

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Top Publication Venues</h3>
        {hasMore && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-blue-600 hover:underline font-medium"
          >
            {showAll ? 'Show Less' : 'View All'}
          </button>
        )}
      </div>

      <div className="space-y-4">
        {displayedJournals.map((journal) => {
          const color = getColorByImpactFactor(journal.avgImpactFactor);
          const impactPercent = (journal.avgImpactFactor / maxImpact) * 100;

          return (
            <div key={journal.name} className="flex items-center gap-3">
              {/* Avatar with first letter */}
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                style={{ backgroundColor: color }}
              >
                {journal.name[0]?.toUpperCase()}
              </div>

              {/* Journal Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{journal.name}</p>
                <p className="text-xs text-gray-400">
                  {journal.count} Pub{journal.count > 1 ? 's' : ''} • {journal.citations} Citations
                </p>
              </div>

              {/* Impact Factor Display */}
              <div className="text-right flex-shrink-0">
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded inline-block"
                  style={{ backgroundColor: color + '20', color: color }}
                >
                  {journal.avgImpactFactor.toFixed(2)}
                </span>
                {/* Progress Bar */}
                <div className="w-24 h-1.5 bg-gray-100 rounded-full mt-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${impactPercent}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Show All Info */}
      {showAll && hasMore && (
        <div className="mt-4 pt-4 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-500">
            Affichage de tous les {journals.length} journaux (triés par Avg IF)
          </p>
        </div>
      )}

      {/* No more journals message */}
      {!showAll && hasMore && (
        <div className="mt-4 pt-4 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-400">
            +{journals.length - 5} other venue{journals.length - 5 > 1 ? 's' : ''}
          </p>
        </div>
      )}
    </div>
  );
}