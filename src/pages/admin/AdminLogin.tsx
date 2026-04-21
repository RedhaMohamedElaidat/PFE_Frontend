// pages/admin/AdminLogin.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, Eye, EyeOff, AlertCircle, Loader } from 'lucide-react';
import API from '../../services/api';

export const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username || !password) {
      setError('Please enter both username and password');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      console.log('1. Tentative de login...');
      const response = await API.post('/users/login/', {
        username,
        password
      });
      
      console.log('2. Login response:', response.data);
      
      const { access, refresh } = response.data;
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      
      // Configurer l'en-tête Authorization pour les requêtes suivantes
      API.defaults.headers.common['Authorization'] = `Bearer ${access}`;
      
      console.log('3. Récupération user info...');
      const userResponse = await API.get('/users/users/me/');
      const user = userResponse.data;
      console.log('4. User info:', user);
      
      // Vérifier si l'utilisateur a un profil Admin (personnalisé)
      let isAdmin = false;
      let adminRole = null;
      
      try {
        console.log('5. Vérification admin-check...');
        const adminCheck = await API.get('/users/admin-check/');
        console.log('6. Admin check response:', adminCheck.data);
        if (adminCheck.data.is_admin) {
          isAdmin = true;
          adminRole = adminCheck.data.role;
          console.log('7. Utilisateur est admin! Role:', adminRole);
        }
      } catch (adminErr: any) {
        console.log('Admin check error:', adminErr);
        if (user.is_superuser || user.is_staff) {
          isAdmin = true;
          adminRole = user.is_superuser ? 'super_admin' : 'staff';
          console.log('Fallback: utilisateur est staff/superuser');
        }
      }
      
      if (isAdmin) {
        const userData = { 
          ...user, 
          role: adminRole || 'admin',
          is_admin: true 
        };
        localStorage.setItem('user', JSON.stringify(userData));
        console.log('8. User saved in localStorage:', userData);
        console.log('9. Navigation vers /admin/dashboard...');
        navigate('/admin/dashboard');
        console.log('10. Navigation appelée');
      } else {
        console.log('Utilisateur non admin');
        setError('Access denied. Admin privileges required.');
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        delete API.defaults.headers.common['Authorization'];
      }
      
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.response?.data?.detail || err.response?.data?.error || 'Invalid credentials');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Admin Panel</h1>
          <p className="text-gray-300">Sign in to manage your platform</p>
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
              <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your username"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? <EyeOff className="w-5 h-5 text-gray-400" /> : <Eye className="w-5 h-5 text-gray-400" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Shield className="w-5 h-5" />}
              Sign In
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              This area is restricted to authorized administrators only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};