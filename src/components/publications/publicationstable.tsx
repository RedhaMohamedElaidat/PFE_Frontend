import React, { useEffect, useState } from 'react';
import {
  Search, ChevronDown, MoreHorizontal,
  ChevronLeft, ChevronRight, Plus, RefreshCw
} from 'lucide-react';
import { getMyPublications } from '../../services/api';

type Publication = {
  id: string;
  title: string;
  publication_year: number;
  journal: any;
  citation_count: number;
  type: string;
};

export const PublicationsTable: React.FC = () => {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [filtered, setFiltered] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 5;

  // ================= FETCH =================
  const fetchPublications = async () => {
    try {
      setLoading(true);
      const res = await getMyPublications();
      setPublications(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error("Error loading publications", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublications();
  }, []);

  // ================= SEARCH =================
  useEffect(() => {
    const result = publications.filter((pub) =>
      pub.title.toLowerCase().includes(search.toLowerCase())
    );
    setFiltered(result);
    setCurrentPage(1);
  }, [search, publications]);

  // ================= PAGINATION =================
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginated = filtered.slice(start, start + ITEMS_PER_PAGE);
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);

  if (loading) {
    return <div className="p-6 text-gray-500">Loading publications...</div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">

      {/* HEADER */}
      <div className="flex items-center justify-between mb-4">

        {/* LEFT */}
        <div className="flex items-center gap-3">

          {/* SEARCH */}
          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 w-64">
            <Search size={14} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="text-sm outline-none text-gray-600 w-full bg-transparent"
              placeholder="Search publications..."
            />
          </div>

          {/* FILTERS (UI only for now) */}
          {['Year', 'Type', 'Journal'].map((f) => (
            <button key={f} className="flex items-center gap-1 text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50">
              {f} <ChevronDown size={13} />
            </button>
          ))}
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">Sort by:</span>

          <button className="flex items-center gap-1 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50">
            Newest First <ChevronDown size={13} />
          </button>

          {/* REFRESH */}
          <button
            onClick={fetchPublications}
            className="flex items-center gap-1.5 text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50"
          >
            <RefreshCw size={13} /> Sync Data
          </button>

          {/* ADD */}
          <button className="flex items-center gap-1.5 bg-blue-600 text-white text-sm px-3 py-2 rounded-lg hover:bg-blue-700">
            <Plus size={14} /> Add Publication
          </button>
        </div>
      </div>

      {/* TABLE */}
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-400 border-b border-gray-100">
            <th className="text-left pb-3">TITLE</th>
            <th className="text-left pb-3">YEAR</th>
            <th className="text-left pb-3">JOURNAL</th>
            <th className="text-left pb-3">CITATIONS</th>
            <th className="text-left pb-3">TYPE</th>
            <th className="text-left pb-3">ACTIONS</th>
          </tr>
        </thead>

        <tbody>
          {paginated.map((pub) => (
            <tr key={pub.id} className="border-b border-gray-50 hover:bg-gray-50">

              <td className="py-3.5 font-medium text-gray-800 max-w-xs truncate pr-4">
                {pub.title}
              </td>

              <td className="py-3.5 text-gray-500">
                {pub.publication_year}
              </td>

              <td className="py-3.5 text-gray-500">
                {typeof pub.journal === 'object'
                  ? pub.journal?.name
                  : pub.journal}
              </td>

              <td className="py-3.5">
                <span className="bg-blue-50 text-blue-600 text-xs px-2.5 py-1 rounded-full">
                  {pub.citation_count} Cit.
                </span>
              </td>

              <td className="py-3.5 text-gray-500">
                {pub.type}
              </td>

              <td className="py-3.5">
                <button className="text-gray-400 hover:text-gray-600">
                  <MoreHorizontal size={16} />
                </button>
              </td>

            </tr>
          ))}
        </tbody>
      </table>

      {/* PAGINATION */}
      <div className="flex items-center justify-between mt-4 pt-2">
        <span className="text-xs text-gray-400">
          Showing <strong>{start + 1}-{start + paginated.length}</strong> of{' '}
          <strong>{filtered.length}</strong>
        </span>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage((p) => p - 1)}
            disabled={currentPage === 1}
            className="p-1.5 text-gray-400 disabled:opacity-30"
          >
            <ChevronLeft size={15} />
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentPage(i + 1)}
              className={`w-8 h-8 text-xs rounded-lg ${
                currentPage === i + 1
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage((p) => p + 1)}
            disabled={currentPage === totalPages}
            className="p-1.5 text-gray-400"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};