// services/api.ts
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

// ================= CONFIG =================
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// ================= TOKEN HELPERS =================
const getAccessToken = () => localStorage.getItem("access_token");
const getRefreshToken = () => localStorage.getItem("refresh_token");

const setAccessToken = (token: string) => {
  localStorage.setItem("access_token", token);
};

// Supprimer setRefreshToken si non utilisé
// const setRefreshToken = (token: string) => {
//   localStorage.setItem("refresh_token", token);
// };

const clearAuth = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");
};

// ================= REQUEST INTERCEPTOR =================
API.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ================= RESPONSE INTERCEPTOR =================
API.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest: any = error.config;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = getRefreshToken();

        if (!refreshToken) {
          clearAuth();
          window.location.href = "/login";
          return Promise.reject(error);
        }

        const response = await axios.post(
          `${import.meta.env.VITE_API_URL}/token/refresh/`,
          { refresh: refreshToken }
        );

        const newAccess = response.data.access;
        setAccessToken(newAccess);

        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return API(originalRequest);
      } catch (refreshError) {
        clearAuth();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// ================= AUTH =================
export const registerUser = (userData: {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}) => API.post("/users/register/", userData);

export const loginUser = (credentials: { username: string; password: string }) =>
  API.post("/users/login/", credentials);

export const logoutUser = () => {
  clearAuth();
};

// ================= PUBLICATIONS =================
export const getPublications = () => API.get("/publications/");
export const getPublication = (id: string) => API.get(`/publications/${id}/`);
export const createPublication = (data: any) => API.post("/publications/", data);
export const updatePublication = (id: string, data: any) => API.put(`/publications/${id}/`, data);
export const deletePublication = (id: string) => API.delete(`/publications/${id}/`);
export const getMyPublications = () => API.get("publications/publications/my-publications/");

// ================= RELATIONS =================
export const getPublicationCoauthors = (id: string) => API.get(`/publications/${id}/coauthors/`);
export const getPublicationCitations = (id: string) => API.get(`/publications/${id}/citations/`);
export const getPublicationStats = (id: string) => API.get(`/publications/${id}/stats/`);

// ================= COAUTHORS =================
export const getCoauthors = () => API.get("/coauthors/");
export const getCoauthorsByAuthor = (orcid: string) => API.get(`/coauthors/by_author/?orcid=${orcid}`);
export const getMyCoauthors = () => API.get("/coauthors/coauthors/my-coauthors/");

// ================= USERS =================
export const getCurrentUser = () => API.get("/users/users/me/");
export const updateUserProfile = (data: any) => API.patch("/users/update_profile/", data);

// ================= RESEARCHERS =================
export const getMyResearcher = () => API.get("/users/researchers/me/");
export const getMyResearcherStats = () => API.get("/users/researchers/me/stats/");
export const getResearcherStats = (id: string) => API.get(`/researchers/${id}/stats/`);
export const syncResearcher = (id: string) => API.post(`/researchers/${id}/sync-publications/`);
export const connectOrcid = (id: string, orcid: string) => API.post(`/researchers/${id}/connect-orcid/`, { orcid });

// ================= POST-REGISTRATION UPGRADE =================
export const connectOrcidAfterRegister = (orcid: string) =>
  API.post("/users/researchers/connect-orcid/", { orcid });

export const updateResearchField = (researchField: string) =>
  API.patch("/users/researchers/me/update-profile/", { research_field: researchField });

export const syncResearcherPublications = () =>
  API.post("/users/researchers/me/sync-publications/");

// ================= CHATBOT =================
export const askChatbot = (message: string) => API.post("/chatbot/", { message });

export const upgradeToResearcher = (data: { orcid?: string }) =>
  API.post("/users/upgrade-to-researcher/", data);

export const getResearcherPublications = () => 
  API.get("/publications/researcher/my-publications/");

export const getPublicationsByYear = () => 
  API.get("/publications/researcher/publications-by-year/");

export const updateMyResearcherProfile = (data: {
  first_name?: string;
  last_name?: string;
  institution?: string;
  position?: string;
  bio?: string;
  phone?: string;
  research_field?: string;
}) => API.patch("/users/researchers/me/update-profile/", data);

export const changePassword = (data: {
  current_password: string;
  new_password: string;
  confirm_password?: string;
}) => API.post("/users/change-password/", data);

// ================= TEAMS =================
export const getTeams = () => API.get("/teams/");
export const getTeam = (id: number) => API.get(`/teams/${id}/`);
export const createTeam = (data: { name: string; description?: string; laboratory?: number }) => 
  API.post("/teams/", data);
export const updateTeam = (id: number, data: { name?: string; description?: string; laboratory?: number }) => 
  API.patch(`/teams/${id}/`, data);
export const deleteTeam = (id: number) => API.delete(`/teams/${id}/`);
export const getTeamMembers = (teamId: number) => API.get(`/teams/${teamId}/members/`);
export const addTeamMember = (teamId: number, userId: number) => 
  API.post(`/teams/${teamId}/add_member/`, { user_id: userId });

export const getTeamStats = (teamId: number) => API.get(`/teams/${teamId}/stats/`);
export const getTeamLeader = (teamId: number) => API.get(`/teams/${teamId}/leader/`);


export default API;

// ================= À AJOUTER DANS api.ts =================

/**
 * Récupère les publications d'un chercheur en:
 * 1. Récupérant TOUS les coauthors
 * 2. Matchant author_name avec le full_name du chercheur
 * 3. Extrayant les publications uniques
 * 
 * @param fullName - Le nom complet du chercheur (ex: "Nadia Belas")
 * @returns Les publications du chercheur
 */
export const getResearcherPublicationsByName = async (fullName: string) => {
  try {
    const response = await getCoauthors();
    let allCoauthors: any[] = Array.isArray(response.data) ? response.data : response.data.results || [];
    
    // AFFICHE TOUT pour debugger
    console.log('ALL COAUTHORS:', allCoauthors);
    console.log('Searching for:', fullName);
    
    const normalizedSearch = fullName.toLowerCase().trim();
    
    const matching = allCoauthors.filter((c: any) => {
      // Cherche dans TOUS les champs possibles
      const fields = [
        c.author_name?.toLowerCase() || '',
        c.name?.toLowerCase() || '',
        c.full_name?.toLowerCase() || '',
        c.linked_user?.full_name?.toLowerCase() || '',
      ].join(' ');
      
      return fields.includes(normalizedSearch);
    });
    
    console.log('MATCHING COAUTHORS:', matching);
    
    const publications = Array.from(
      new Map(
        matching.map((c: any) => [c.publication?.id, c.publication])
      ).values()
    );
    
    return { data: publications };
  } catch (error) {
    console.error('Error:', error);
    return { data: [] };
  }
};

// services/api.ts - Ajoutez cette fonction

/**
 * Debug: Affiche tous les coauthors et leurs publications
 */
export const debugAllCoauthors = async () => {
  try {
    const response = await getCoauthors();
    const allCoauthors = Array.isArray(response.data) ? response.data : response.data.results || [];
    
    console.log('=== DEBUG COAUTHORS ===');
    console.log('Total coauthors:', allCoauthors.length);
    
    allCoauthors.forEach((coauthor: any, index: number) => {
      console.log(`\n[${index}] Coauthor:`, {
        id: coauthor.id,
        author_name: coauthor.author_name,
        linked_user: coauthor.linked_user?.full_name || coauthor.linked_user?.username,
        publication: coauthor.publication ? {
          id: coauthor.publication.id,
          title: coauthor.publication.title?.substring(0, 50),
          year: coauthor.publication.publication_year
        } : null
      });
    });
    
    return { data: allCoauthors };
  } catch (error) {
    console.error('Debug error:', error);
    return { data: [] };
  }
};


export const getTeamCollaborations = async (teamId: number) => {
  try {
    console.log('=== FETCHING TEAM COLLABORATIONS ===');
    console.log('Team ID:', teamId);
    
    // Appeler le nouvel endpoint backend
    const response = await API.get(`/teams/${teamId}/collaborations/`);
    
    console.log('Backend collaborations response:', response.data);
    
    // Le backend retourne déjà les données formatées
    return {
      data: {
        teamId: response.data.team_id,
        totalCollaborators: response.data.total_collaborators,
        internalCollabs: response.data.internal_collabs,
        externalCollabs: response.data.external_collabs,
        countries: response.data.countries,
        internalCollaborators: response.data.internal_collaborators || [],
        externalCollaborators: response.data.external_collaborators || [],
        topCollaborators: response.data.top_collaborators || [],
        geographicDistribution: response.data.geographic_distribution || [],
        timeline: response.data.timeline || [],
      }
    };
  } catch (error) {
    console.error('Error fetching team collaborations:', error);
    return { data: null };
  }
};

export const getLaboratories = () => API.get("/laboratories/");

// ✅ getTeamLaboratory - ajoutez cette fonction
export const getTeamLaboratory = (teamId: number) => API.get(`/teams/${teamId}/laboratory/`);




// services/api.ts

// ================= RESEARCHERS =================
export const getAllResearchers = () => API.get("/users/researchers/");
export const searchResearchers = (query: string) => API.get(`/users/researchers/?search=${query}`);


// services/api.ts

// ================= LABORATORIES =================
export const getLaboratory = (id: number) => API.get(`/laboratories/laboratories/${id}/`);
export const getLaboratoryStats = (id: number) => API.get(`/laboratories/laboratories/${id}/stats/`);

// Récupérer les collaborations du laboratoire (NOUVEL ENDPOINT)







// services/api.ts - AJOUTEZ CES FONCTIONS DANS LA SECTION LABORATORIES

// ================= LABORATORIES (COMPLET) =================
export const getLaboratoryTeams = (id: number) => API.get(`/laboratories/laboratories/${id}/teams/`);
export const getLaboratoryPublications = (id: number, params?: { year?: number; page?: number; page_size?: number }) => 
  API.get(`/laboratories/laboratories/${id}/publications/`, { params });
export const getLaboratoryPublicationsByYear = (id: number) => 
  API.get(`/laboratories/laboratories/${id}/publications/by-year/`);
export const getLaboratoryRecentPublications = (id: number, limit?: number) => 
  API.get(`/laboratories/laboratories/${id}/publications/recent/`, { params: { limit } });
export const getLaboratoryCollaborations = (id: number) => 
  API.get(`/laboratories/laboratories/${id}/collaborations/`);
export const getLaboratoryInternationalCollaborations = (id: number) => 
  API.get(`/laboratories/laboratories/${id}/collaborations/international/`);
export const getLaboratoryMembers = (id: number) => 
  API.get(`/laboratories/laboratories/${id}/members/`);
export const getLaboratoryMembersDetailed = (id: number) => 
  API.get(`/laboratories/laboratories/${id}/members/detailed/`);
export const getLaboratoryTopResearchers = (id: number, n?: number) => 
  API.get(`/laboratories/laboratories/${id}/top_researchers/`, { params: { n } });
export const getLaboratoryDashboard = (id: number) => 
  API.get(`/laboratories/laboratories/${id}/dashboard/`);

// Récupérer les équipes d'un laboratoire (version alternative)
export const getLaboratoryTeamsList = async (labId: number) => {
  const response = await getLaboratoryTeams(labId);
  return response;
};

// Check Lab Manager
export const checkLabManager = () => API.get('/users/lab-manager-check/');
export const labManagerLogin = () => API.get('/users/lab-manager-login/');

// À AJOUTER à votre api.ts dans la section TEAMS
// ================= TEAMS (SECTION COMPLÈTE) =================


// NOUVELLES FONCTIONS - À AJOUTER
/**
 * Récupère les publications d'une équipe
 * @param teamId - ID de l'équipe
 * @returns Liste des publications de l'équipe
 */
export const getTeamPublications = (teamId: number) => 
  API.get(`/teams/${teamId}/publications/`);

/**
 * Récupère les co-auteurs d'une équipe
 * @param teamId - ID de l'équipe
 * @returns Liste des co-auteurs externes de l'équipe
 */
export const getTeamCoauthors = (teamId: number) => 
  API.get(`/teams/${teamId}/coauthors/`);

/**
 * Récupère les stats détaillées d'une équipe
 * @param teamId - ID de l'équipe
 * @returns Stats complètes (publications, collaborateurs, h-index, etc.)
 */
export const getTeamDetailedStats = (teamId: number) => 
  API.get(`/teams/${teamId}/detailed-stats/`);

/**
 * Récupère les collaborations d'une équipe
 * @param teamId - ID de l'équipe
 * @returns Données de collaboration interne/externe
 */
export const getTeamCollaborations2 = (teamId: number) => 
  API.get(`/teams/${teamId}/collaborations/`);


// Dans api.ts, ajoute :
export const getAllTeamMembers = () => API.get("/teams/members/");


export const setTeamLeader = (teamId: number, userId: number) => 
  API.post(`/teams/${teamId}/set-leader/`, { user_id: userId });
export const removeTeamMember = (teamId: number, userId: number) => 
  API.post(`/teams/${teamId}/remove_member/`, { user_id: userId });

// services/api.ts
export const deleteLaboratory = (id: number) => API.delete(`/laboratories/${id}/`);



// services/api.ts - Ajoutez ces fonctions à la fin du fichier

// ================= INSTITUTION DIRECTOR =================
/**
 * Vérifie si l'utilisateur connecté est directeur d'institution
 * @returns Informations sur le directeur et son institution
 */
export const checkInstitutionDirector = () => 
  API.get('/users/institution-director-check/');

/**
 * Login spécifique pour les directeurs d'institution
 * @param credentials - { username: string, password: string }
 * @returns Tokens JWT + informations institution
 */
export const institutionLogin = (credentials: { username: string; password: string }) => 
  API.post('/users/institution-login/', credentials);

/**
 * Récupère le dashboard complet d'une institution
 * @param institutionId - ID de l'institution
 * @returns Données statistiques complètes
 */
export const getInstitutionDashboard = (institutionId: number) => 
  API.get(`/institutions/${institutionId}/dashboard/`);

/**
 * Récupère les laboratoires d'une institution
 * @param institutionId - ID de l'institution
 * @returns Liste des laboratoires
 */
export const getInstitutionLaboratories = (institutionId: number) => 
  API.get(`/institutions/${institutionId}/laboratories/`);

/**
 * Récupère les statistiques d'une institution
 * @param institutionId - ID de l'institution
 * @returns Statistiques globales
 */
export const getInstitutionStats = (institutionId: number) => 
  API.get(`/institutions/${institutionId}/stats/`);

// services/api.ts - Ajoutez ces fonctions à la fin du fichier, dans la section INSTITUTION DIRECTOR

// ================= INSTITUTION LABORATORY MANAGEMENT =================

/**
 * Récupère les utilisateurs disponibles pour être nommés chef de laboratoire
 * (Utilisateurs qui ne sont ni LabManager ni TeamLeader)
 * @param institutionId - ID de l'institution
 * @returns Liste des utilisateurs disponibles
 */
export const getAvailableUsers = (institutionId: number) => 
  API.get(`/institutions/institutions/${institutionId}/available-users/`);

/**
 * Crée un nouveau laboratoire dans l'institution
 * @param institutionId - ID de l'institution
 * @param data - Données du laboratoire { name, description, website, manager_id }
 * @returns Le laboratoire créé
 */
export const createLaboratory = (institutionId: number, data: {
  name: string;
  description?: string;
  website?: string;
  manager_id?: number | null;
}) => API.post(`/institutions/institutions/${institutionId}/create-laboratory/`, data);

/**
 * Met à jour un laboratoire existant
 * @param institutionId - ID de l'institution
 * @param labId - ID du laboratoire
 * @param data - Données à mettre à jour { name, description, website, manager_id }
 * @returns Le laboratoire mis à jour
 */
export const updateLaboratory = (institutionId: number, labId: number, data: {
  name?: string;
  description?: string;
  website?: string;
  manager_id?: number | null;
}) => API.put(`/institutions/institutions/${institutionId}/update-laboratory/${labId}/`, data);

/**
 * Supprime un laboratoire
 * @param institutionId - ID de l'institution
 * @param labId - ID du laboratoire à supprimer
 * @returns Message de confirmation
 */
export const deleteLaboratoryFromInstitution = (institutionId: number, labId: number) => 
  API.delete(`/institutions/institutions/${institutionId}/delete-laboratory/${labId}/`);

/**
 * Récupère toutes les informations d'un laboratoire spécifique
 * @param labId - ID du laboratoire
 * @returns Détails du laboratoire
 */
export const getLaboratoryDetails = (labId: number) => 
  API.get(`/laboratories/laboratories/${labId}/`);

/**
 * Met à jour les informations d'un laboratoire (alternative directe)
 * @param labId - ID du laboratoire
 * @param data - Données à mettre à jour
 */
export const updateLaboratoryDirect = (labId: number, data: {
  name?: string;
  description?: string;
  website?: string;
  institution?: number;
}) => API.patch(`/laboratories/laboratories/${labId}/`, data);

/**
 * Récupère tous les laboratoires d'une institution avec leurs statistiques
 * @param institutionId - ID de l'institution
 * @returns Liste des laboratoires avec statistiques
 */
export const getInstitutionLaboratoriesWithStats = (institutionId: number) => 
  API.get(`/institutions/institutions/${institutionId}/dashboard/`);

// ================= INSTITUTION TEAM MANAGEMENT =================

/**
 * Récupère toutes les équipes de l'institution
 * @param institutionId - ID de l'institution
 * @returns Liste des équipes
 */
export const getInstitutionTeams = (institutionId: number) => 
  API.get(`/institutions/institutions/${institutionId}/teams/`);

/**
 * Récupère tous les chercheurs de l'institution
 * @param institutionId - ID de l'institution
 * @returns Liste des chercheurs
 */
export const getInstitutionResearchers = (institutionId: number) => 
  API.get(`/institutions/institutions/${institutionId}/researchers/`);

// ================= INSTITUTION TEAM MANAGEMENT =================

/**
 * Récupère les chercheurs disponibles pour être MEMBRES d'une équipe
 * (Chercheurs qui ne sont ni TeamLeader ni LabManager)
 * @param institutionId - ID de l'institution
 * @returns Liste des chercheurs disponibles comme membres
 */
export const getAvailableMembers = (institutionId: number) => 
  API.get(`/institutions/institutions/${institutionId}/available-members/`);

/**
 * Récupère les chercheurs disponibles pour être TEAM LEADER
 * (Chercheurs qui ne sont ni TeamLeader, ni LabManager, ET qui ne sont dans AUCUNE équipe)
 * @param institutionId - ID de l'institution
 * @returns Liste des chercheurs disponibles comme team leaders
 */
export const getAvailableTeamLeaders = (institutionId: number) => 
  API.get(`/institutions/institutions/${institutionId}/available-team-leaders/`);