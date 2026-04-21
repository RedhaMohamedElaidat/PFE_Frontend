// components/admin/AdminSidebar.tsx - Version corrigée
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  FileText,
  Settings,
  LogOut,
  Shield,
  TrendingUp,
  Award,
  FlaskConical,
  BookOpen,
  UserCheck,
  CheckCircle,
  XCircle,
  BarChart3,
  University,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

export const AdminSidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set(['institutions', 'analytics']));

  const toggleMenu = (menu: string) => {
    const newExpanded = new Set(expandedMenus);
    if (newExpanded.has(menu)) {
      newExpanded.delete(menu);
    } else {
      newExpanded.add(menu);
    }
    setExpandedMenus(newExpanded);
  };

  const navigation = [
    {
      name: 'Dashboard',
      href: '/admin/dashboard',
      icon: LayoutDashboard,
      exact: true
    },
    {
      name: 'User Management',
      href: '/admin/users',
      icon: Users,
    },
    {
      name: 'Researchers',
      href: '/admin/researchers',
      icon: UserCheck,
    },
    {
      name: 'Institutions',
      icon: University,
      children: [
        { name: 'All Institutions', href: '/admin/institutions', icon: Building2 },
        { name: 'Laboratories', href: '/admin/laboratories', icon: FlaskConical },
        { name: 'Research Teams', href: '/admin/teams', icon: Users },
      ]
    },
    {
      name: 'Publications',
      href: '/admin/publications',
      icon: BookOpen,
    },
    {
      name: 'Analytics',
      icon: BarChart3,
      children: [
        { name: 'Statistics', href: '/admin/statistics', icon: TrendingUp },
        { name: 'Reports', href: '/admin/reports', icon: Award },
      ]
    },
    {
      name: 'Settings',
      href: '/admin/settings',
      icon: Settings,
    },
  ];

  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const getInitials = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`;
    }
    if (user?.username) {
      return user.username.substring(0, 2).toUpperCase();
    }
    return 'AD';
  };

  const getDisplayName = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    return user?.username || 'Administrator';
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    navigate('/admin/login');
  };

  const isRouteActive = (href: string): boolean => {
    const currentPath = location.pathname;
    return currentPath === href || currentPath.startsWith(href + '/');
  };

  const isParentActive = (children: any[]): boolean => {
    return children.some(child => isRouteActive(child.href));
  };

  return (
    <div className={`fixed left-0 top-0 h-screen bg-gray-900 text-white flex flex-col z-30 transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'}`}>
      {/* Logo */}
      <div className={`h-16 flex items-center px-4 border-b border-gray-800 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <div className="flex items-center gap-2">
          <Shield className="w-8 h-8 text-blue-400" />
          {!collapsed && <span className="font-bold text-lg">AdminPanel</span>}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-lg hover:bg-gray-800 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        {navigation.map((item) => {
          if (item.children) {
            const isActive = isParentActive(item.children);
            const isExpanded = expandedMenus.has(item.name);
            
            return (
              <div key={item.name} className="mb-1">
                <button
                  onClick={() => toggleMenu(item.name)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-gray-800 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-5 h-5" />
                    {!collapsed && <span>{item.name}</span>}
                  </div>
                  {!collapsed && (
                    <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  )}
                </button>
                
                {!collapsed && isExpanded && (
                  <div className="ml-7 mt-1 space-y-1">
                    {item.children.map((child) => (
                      <Link
                        key={child.name}
                        to={child.href}
                        className={`flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                          isRouteActive(child.href)
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <child.icon className="w-4 h-4" />
                          <span>{child.name}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }
          
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center justify-between px-4 py-2.5 mx-2 rounded-lg text-sm font-medium transition-colors ${
                isRouteActive(item.href)
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon className="w-5 h-5" />
                {!collapsed && <span>{item.name}</span>}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-800 p-4">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-semibold text-sm shadow-lg">
            {getInitials()}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{getDisplayName()}</p>
              <p className="text-xs text-gray-400">{user?.role === 'Super_Admin' ? 'Super Administrator' : 'Administrator'}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg hover:bg-gray-800 transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5 text-gray-400" />
          </button>
        </div>
      </div>
    </div>
  );
};