import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard,
  Users2,
  FileText, 
  Network, 
  Sparkles, 
  Settings,
  LogOut,
  UserPlus,
  FileBarChart,
  GitCompare
} from 'lucide-react';

const navigation = [
  { 
    section: 'Dashboards',
    items: [
      { name: 'My Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Team Dashboard', href: '/team/dashboard', icon: Users2 },
    ]
  },
  { 
    section: 'Search',
    items: [
      { name: 'Publications', href: '/team/members-publications', icon: FileText },
      { name: 'Collaboration', href: '/team/collaboration', icon: Network },
      { name: 'AI Recommendations', href: '/team/ai-recommendations', icon: Sparkles },
    ]
  },
  { 
    section: 'Team Management',
    items: [
      { name: 'Manage Members', href: '/team/manage-members', icon: UserPlus },
      { name: 'Team Report', href: '/team/report', icon: FileBarChart },
      { name: 'Compare Teams', href: '/team/compare', icon: GitCompare },
    ]
  },
];

export const TeamSidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Récupérer les infos utilisateur depuis localStorage
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  
  // Obtenir les initiales et le nom
  const getInitials = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`;
    }
    return 'TL';
  };
  
  const getDisplayName = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    return user?.username || 'Team Leader';
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    navigate('/team-leader/login');
  };

  return (
    <div className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-primary-600">BiblioPro</h1>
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
                const isActive = location.pathname === item.href;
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
                    <item.icon className="w-5 h-5 mr-3" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        
        {/* Settings */}
        <div className="pt-4">
          <Link
            to="/team/settings"
            className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
              location.pathname === '/team/settings'
                ? 'bg-primary-50 text-primary-600'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Settings className="w-5 h-5 mr-3" />
            Settings
          </Link>
        </div>
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 text-white flex items-center justify-center font-semibold text-sm">
            {getInitials()}
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-medium text-gray-900 truncate">{getDisplayName()}</p>
            <p className="text-xs text-gray-500">Team Leader</p>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>
    </div>
  );
};