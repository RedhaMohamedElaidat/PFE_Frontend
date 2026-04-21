import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard,
  Building2,
  Users,
  FileText,
  TrendingUp,
  Award,
  LogOut,
  BarChart3,
  University,
  Settings,
  FlaskConical,
  Trophy,
  PieChart,
  Sparkles
} from 'lucide-react';
import API from '../../services/api';

export const InstitutionSidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [institutionId, setInstitutionId] = useState<string | null>(null);
  const [institutionName, setInstitutionName] = useState<string>('');

  useEffect(() => {
    const fetchInstitutionInfo = async () => {
      try {
        const response = await API.get('/users/institution-director-check/');
        const data = response.data;
        if (data.is_institution_director) {
          setInstitutionId(String(data.institution_id));
          setInstitutionName(data.institution.name);
          localStorage.setItem('institutionId', String(data.institution_id));
        }
      } catch (error) {
        console.error('Failed to fetch institution info:', error);
      }
    };

    fetchInstitutionInfo();
  }, []);

  const navigation = [
    { 
      name: 'Dashboard', 
      href: `/institution/dashboard/${institutionId}`, 
      icon: LayoutDashboard 
    },
    { 
      name: 'Laboratories', 
      href: `/institution/laboratories/${institutionId}`, 
      icon: Building2 
    },
    { 
      name: 'Teams', 
      href: `/institution/teams/${institutionId}`, 
      icon: Users 
    },
    { 
      name: 'Researchers', 
      href: `/institution/researchers/${institutionId}`, 
      icon: FlaskConical 
    },
    { 
      name: 'Rankings', 
      href: `/institution/rankings/${institutionId}`, 
      icon: Trophy 
    },
    { 
      name: 'AI Recommendations', 
      href: `/institution/stats/${institutionId}`, 
      icon: Sparkles 
    },
    { 
      name: 'Settings', 
      href: `/institution/settings/${institutionId}`, 
      icon: Settings 
    },
  ];

  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  // Fonction pour générer une couleur unique basée sur le nom
  const getAvatarGradient = (name: string) => {
    const gradients = [
      'from-blue-500 to-blue-700',
      'from-purple-500 to-purple-700',
      'from-green-500 to-green-700',
      'from-red-500 to-red-700',
      'from-yellow-500 to-yellow-700',
      'from-pink-500 to-pink-700',
      'from-indigo-500 to-indigo-700',
      'from-teal-500 to-teal-700',
      'from-orange-500 to-orange-700',
      'from-cyan-500 to-cyan-700',
    ];
    
    // Utiliser le nom pour choisir un gradient de manière déterministe
    const index = name.length % gradients.length;
    return gradients[index];
  };

  const getInitials = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
    }
    if (user?.username) {
      return user.username.substring(0, 2).toUpperCase();
    }
    return 'ID';
  };

  const getDisplayName = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    return user?.username || 'Director';
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('institutionId');
    navigate('/login');
  };

  const isRouteActive = (href: string): boolean => {
    const currentPath = location.pathname;
    return currentPath === href || currentPath.startsWith(href + '/');
  };

  // Récupérer le gradient pour l'avatar
  const avatarGradient = getAvatarGradient(getDisplayName());
  const initials = getInitials();

  return (
    <div className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 flex flex-col z-30">
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <University className="w-6 h-6 text-primary-600 mr-2" />
        <h1 className="text-xl font-bold text-primary-600">InstiManager</h1>
      </div>

      <div className="px-4 py-4 border-b border-gray-200">
        <p className="text-xs text-gray-400">Institution</p>
        <p className="text-sm font-medium text-gray-900 truncate">{institutionName || 'Loading...'}</p>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = isRouteActive(item.href);
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-600'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <item.icon className={`w-5 h-5 mr-3 ${isActive ? 'text-primary-600' : 'text-gray-500'}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center">
          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${avatarGradient} text-white flex items-center justify-center font-semibold text-sm shadow-md`}>
            {initials}
          </div>
          <div className="ml-3 flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{getDisplayName()}</p>
            <p className="text-xs text-gray-500">Institution Director</p>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>
    </div>
  );
};