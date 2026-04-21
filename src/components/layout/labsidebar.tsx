// components/common/LabSidebar.tsx
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard,
  Users,
  BookOpen, 
  Globe, 
  Settings,
  LogOut,
  Award,
  FileText,
  TrendingUp,
  FlaskConical,
  Sparkles,
  MessageSquare,
  Brain
} from 'lucide-react';
import API from '../../services/api';

interface LabSidebarProps {
  labId?: string | number;
}

export const LabSidebar: React.FC<LabSidebarProps> = ({ labId }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentLabId, setCurrentLabId] = useState<string | null>(null);

  // Récupérer le labId depuis différentes sources
  useEffect(() => {
    const getLabId = async () => {
      // 1. Si labId est passé en prop, l'utiliser
      if (labId) {
        setCurrentLabId(String(labId));
        localStorage.setItem('labId', String(labId));
        return;
      }

      // 2. Vérifier dans localStorage
      const storedLabId = localStorage.getItem('labId');
      if (storedLabId && storedLabId !== 'null' && storedLabId !== 'undefined') {
        setCurrentLabId(storedLabId);
        return;
      }

      // 3. Récupérer depuis l'utilisateur dans localStorage
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          const id = user.lab_id || user.laboratory_id;
          if (id) {
            setCurrentLabId(String(id));
            localStorage.setItem('labId', String(id));
            return;
          }
        } catch (e) {
          console.error('Failed to parse user from localStorage');
        }
      }

      // 4. Récupérer depuis l'API
      try {
        const response = await API.get('/users/lab-manager-check/');
        const data = response.data;
        if (data.lab_id) {
          setCurrentLabId(String(data.lab_id));
          localStorage.setItem('labId', String(data.lab_id));
        }
      } catch (error) {
        console.error('Failed to fetch lab ID:', error);
      }
    };

    getLabId();
  }, [labId]);

  // Navigation avec labId dynamique
  const navigation = [
    { 
      section: 'Overview',
      items: [
        { 
          name: 'Dashboard', 
          href: currentLabId ? `/lab-leader/dashboard/${currentLabId}` : '/lab-leader/dashboard', 
          icon: LayoutDashboard 
        },
      ]
    },
    { 
      section: 'Laboratory',
      items: [
        { name: 'Teams', href: '/lab/manage-teams', icon: Users },
        { name: 'Collaborations', href: '/lab/labcollaboration', icon: Globe },
        { 
          name: 'AI Recommendations', 
          href: currentLabId ? `/lab/labAIrecommandation/${currentLabId}` : '/lab/labAIrecommandation', 
          icon: Sparkles,
          
          
        },
        { name: 'Settings', href: '/lab/LabSettings', icon: Settings },
      ]
    },
  ];

  // Récupérer les infos utilisateur depuis localStorage
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  
  // Obtenir les initiales et le nom
  const getInitials = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`;
    }
    return 'LM';
  };
  
  const getDisplayName = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    return user?.username || 'Lab Manager';
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('labId');
    navigate('/lab-leader/login');
  };

  // Fonction pour construire le chemin avec labId si nécessaire
  const getHref = (href: string) => {
    // Si le href contient déjà un labId, retourner tel quel
    if (href.includes('/dashboard/') || href.includes('/labAIrecommandation/')) {
      return href;
    }
    
    // Si on a un labId, l'ajouter aux routes qui en ont besoin
    if (currentLabId) {
      const routesNeedingLabId = [
        '/lab-leader/dashboard',
        '/lab-leader/researchers',
        '/lab-leader/collaborations',
        '/lab-leader/publications-report',
        '/lab-leader/metrics',
        '/lab/LabSettings',
        '/lab/publications',
        '/lab/labAIrecommandation'
      ];
      
      if (routesNeedingLabId.includes(href)) {
        return `${href}/${currentLabId}`;
      }
    }
    
    return href;
  };

  // Vérifier si une route est active
  const isRouteActive = (href: string): boolean => {
    const currentPath = location.pathname;
    const targetPath = getHref(href);
    
    // Vérifier l'égalité exacte ou si le chemin courant commence par le chemin cible
    return currentPath === targetPath || currentPath.startsWith(targetPath + '/');
  };

  return (
    <div className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 flex flex-col z-30">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <FlaskConical className="w-6 h-6 text-emerald-600 mr-2" />
        <h1 className="text-xl font-bold text-emerald-600">LabManager</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
        {navigation.map((section) => (
          <div key={section.section}>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 mb-3">
              {section.section}
            </div>
            <div className="space-y-1">
              {section.items.map((item) => {
                const href = getHref(item.href);
                const isActive = isRouteActive(item.href);
                
                return (
                  <Link
                    key={item.name}
                    to={href}
                    className={`flex items-center justify-between px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center">
                      <item.icon className={`w-5 h-5 mr-3 ${isActive ? 'text-emerald-600' : 'text-gray-500'}`} />
                      <span>{item.name}</span>
                    </div>
                    
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white flex items-center justify-center font-semibold text-sm">
            {getInitials()}
          </div>
          <div className="ml-3 flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{getDisplayName()}</p>
            <p className="text-xs text-gray-500">Lab Manager</p>
            {user?.lab_name && (
              <p className="text-xs text-gray-400 truncate">{user.lab_name}</p>
            )}
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>
    </div>
  );
};