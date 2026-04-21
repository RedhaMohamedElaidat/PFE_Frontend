// src/types/publication.ts
export interface Publication {
  id: number;
  title: string;
  abstract?: string;
  publication_year: number;
  doi?: string;
  type: 'Article' | 'Book' | 'Conference_Paper' | 'Review';
  journal?: {
    id: number;
    name: string;
    impact_factor?: number;
  };
  citation_count: number;
  altmetric_score?: number;
  is_validated: boolean;
  keywords?: { id: number; label: string }[];
}