import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, 
  FileText, 
  Users, 
  Sparkles, 
  Settings,
  LogOut 
} from 'lucide-react';
import { getCurrentUser, logoutUser } from '../../services/api';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'My Publications', href: '/publications', icon: FileText },
  { name: 'Collaboration', href: '/collaboration', icon: Users },
  { name: 'AI Recommendations', href: '/ai-recommendations', icon: Sparkles },
  { name: 'Settings', href: '/settings', icon: Settings },
];

interface User {
  first_name: string;
  last_name: string;
  email: string;
}

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await getCurrentUser();
      setUser(response.data);
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
      // Ne pas afficher d'erreur visible, juste utiliser les infos par défaut
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  // Générer les initiales
  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return 'U';
    const first = firstName?.[0]?.toUpperCase() || '';
    const last = lastName?.[0]?.toUpperCase() || '';
    return (first + last).slice(0, 2) || 'U';
  };

  const initials = getInitials(user?.first_name, user?.last_name);
  const fullName = user 
    ? `${user.first_name} ${user.last_name}`.trim() 
    : 'User';

  return (
    <div className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-blue-600">BiblioPro</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1">
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 mb-3">
          Dashboards
        </div>
        {navigation.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <item.icon className="w-5 h-5 mr-3" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-200 p-4">
        {loading ? (
          <div className="flex items-center animate-pulse">
            <div className="w-10 h-10 rounded-full bg-gray-200"></div>
            <div className="ml-3 flex-1">
              <div className="h-4 bg-gray-200 rounded w-24 mb-1"></div>
              <div className="h-3 bg-gray-200 rounded w-16"></div>
            </div>
          </div>
        ) : (
          <div className="flex items-center">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center font-semibold text-sm flex-shrink-0">
              {initials}
            </div>

            {/* User Info */}
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {fullName}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.email || 'Researcher'}
              </p>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="ml-2 p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4 text-gray-500 hover:text-gray-700" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;