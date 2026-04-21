// pages/team/TeamLeaderLogin.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, AlertCircle, Loader } from 'lucide-react';
import API from '../../services/api';

interface LoginFormData {
  username: string;
  password: string;
}

export const TeamLeaderLogin: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<LoginFormData>({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.username || !formData.password) {
      setError('Veuillez remplir tous les champs');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Étape 1: Login standard
      const loginResponse = await API.post('/users/login/', {
        username: formData.username,
        password: formData.password
      });

      const { access, refresh } = loginResponse.data;

      // Stocker les tokens immédiatement
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);

      // Étape 2: Vérifier si l'utilisateur est un Team Leader
      const teamLeaderCheckResponse = await API.get('/users/check-team-leader/');
      const teamLeaderData = teamLeaderCheckResponse.data;

      if (!teamLeaderData.is_team_leader) {
        setError('Accès non autorisé. Cette page est réservée aux Team Leaders.');
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setLoading(false);
        return;
      }

      // Étape 3: Récupérer les détails de l'équipe
      const teamResponse = await API.get(`/teams/${teamLeaderData.team_id}/`);
      const teamData = teamResponse.data;

      // Stocker les informations complètes de l'utilisateur
      localStorage.setItem('user', JSON.stringify({
        id: teamLeaderData.user.id,
        username: teamLeaderData.user.username,
        email: teamLeaderData.user.email,
        first_name: teamLeaderData.user.first_name,
        last_name: teamLeaderData.user.last_name,
        role: 'team_leader',
        is_team_leader: true,
        team_id: teamLeaderData.team_id,
        team_name: teamLeaderData.team_name,
        team: teamData
      }));

      // Rediriger vers le dashboard
      navigate(`/team-leader/dashboard/${teamLeaderData.team_id}`);

    } catch (err: any) {
      console.error('Login error:', err);
      
      if (err.response?.status === 401) {
        setError('Nom d\'utilisateur ou mot de passe incorrect');
      } else if (err.response?.status === 403) {
        setError('Accès non autorisé. Cette page est réservée aux Team Leaders.');
      } else if (err.code === 'ERR_NETWORK') {
        setError('Impossible de se connecter au serveur. Vérifiez que le backend est démarré.');
      } else if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Erreur de connexion. Veuillez réessayer.');
      }
      
      // Nettoyer les tokens en cas d'erreur
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-2xl mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Team Leader Access
          </h1>
          <p className="text-gray-600">
            Connectez-vous pour gérer votre équipe
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-700">{error}</div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom d'utilisateur
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Entrez votre nom d'utilisateur"
                  disabled={loading}
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Entrez votre mot de passe"
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Connexion en cours...
                </>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Cette page est réservée aux Team Leaders. <br />
              Si vous n'êtes pas Team Leader, veuillez utiliser le portail approprié.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};