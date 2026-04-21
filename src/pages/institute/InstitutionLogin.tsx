// pages/institution/InstitutionLogin.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Mail, Lock, AlertCircle, Loader, University } from 'lucide-react';
import API from '../../services/api';

interface LoginFormData {
  username: string;
  password: string;
}

export const InstitutionLogin: React.FC = () => {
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

      // Étape 2: Vérifier si l'utilisateur est un Institution Director
      const directorCheckResponse = await API.get('/users/institution-director-check/');
      const directorData = directorCheckResponse.data;

      if (!directorData.is_institution_director) {
        setError('Accès non autorisé. Cette page est réservée aux directeurs d\'institution.');
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setLoading(false);
        return;
      }

      // Stocker les informations complètes de l'utilisateur
      const userData = {
        id: directorData.user.id,
        username: directorData.user.username,
        email: directorData.user.email,
        first_name: directorData.user.first_name,
        last_name: directorData.user.last_name,
        full_name: directorData.user.full_name,
        role: 'institution_director',
        is_institution_director: true,
        institution_id: directorData.institution_id,
        institution_name: directorData.institution?.name,
      };
      
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('institutionId', String(directorData.institution_id));

      // ✅ Rediriger vers le dashboard de l'institution
      navigate(`/institution/dashboard/${directorData.institution_id}`);

    } catch (err: any) {
      console.error('Login error:', err);
      
      if (err.response?.status === 401) {
        setError('Nom d\'utilisateur ou mot de passe incorrect');
      } else if (err.response?.status === 403) {
        if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else {
          setError('Accès non autorisé. Cette page est réservée aux directeurs d\'institution.');
        }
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
      localStorage.removeItem('institutionId');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <University className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Institution - Accès Directeur
          </h1>
          <p className="text-gray-600">
            Connectez-vous pour gérer votre institution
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
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Entrez votre mot de passe"
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
              Cette page est réservée aux Directeurs d'Institution. <br />
              Si vous n'êtes pas directeur, veuillez utiliser le portail approprié.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};