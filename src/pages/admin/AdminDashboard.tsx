// pages/admin/AdminDashboard.tsx
import React, { useState, useEffect } from 'react';
import {
  Users,
  Building2,
  FileText,
  TrendingUp,
  Award,
  CheckCircle,
  UserCheck,
  FlaskConical,
  BookOpen,
  Download,
  RefreshCw,
  Loader,
  AlertCircle,
  Activity,
  BarChart3,
  PieChart
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { AdminLayout } from '../../components/admin/AdminLayout';
import API from '../../services/api';

interface DashboardStats {
  total_users: number;
  active_users: number;
  inactive_users: number;
  total_researchers: number;
  total_laboratories: number;
  total_teams: number;
  total_publications: number;
  total_citations: number;
  total_institutions: number;
  avg_h_index: number;
}

interface TopItem {
  id: number;
  name: string;
  value: number;
  growth: number;
}

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [topLaboratories, setTopLaboratories] = useState<TopItem[]>([]);
  const [topResearchers, setTopResearchers] = useState<TopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch admin dashboard stats
      const statsResponse = await API.get('/users/admin/dashboard/stats/');
      setStats(statsResponse.data);
      
      // Fetch top laboratories
      const labsResponse = await API.get('/users/admin/laboratories/');
      setTopLaboratories(labsResponse.data.slice(0, 5).map((lab: any, index: number) => ({
        id: lab.ID,
        name: lab.name,
        value: 0, // Vous pouvez calculer le nombre de publications plus tard
        growth: (5 - index) * 5
      })));
      
      // Fetch top researchers
      const researchersResponse = await API.get('/users/admin/researchers/');
      setTopResearchers(researchersResponse.data.slice(0, 5).map((res: any, index: number) => ({
        id: res.id,
        name: res.user?.username || 'Unknown',
        value: res.h_index || 0,
        growth: (5 - index) * 3
      })));
      
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      setError(err.response?.data?.error || 'Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Total Users', value: stats?.total_users || 0, icon: Users, color: 'blue' },
    { label: 'Active Users', value: stats?.active_users || 0, icon: CheckCircle, color: 'green' },
    { label: 'Researchers', value: stats?.total_researchers || 0, icon: UserCheck, color: 'purple' },
    { label: 'Institutions', value: stats?.total_institutions || 0, icon: Building2, color: 'indigo' },
    { label: 'Laboratories', value: stats?.total_laboratories || 0, icon: FlaskConical, color: 'orange' },
    { label: 'Research Teams', value: stats?.total_teams || 0, icon: Users, color: 'pink' },
    { label: 'Publications', value: stats?.total_publications?.toLocaleString() || 0, icon: BookOpen, color: 'emerald' },
    { label: 'Citations', value: stats?.total_citations?.toLocaleString() || 0, icon: TrendingUp, color: 'red' },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, string> = {
      blue: 'bg-blue-100 text-blue-600',
      green: 'bg-green-100 text-green-600',
      purple: 'bg-purple-100 text-purple-600',
      indigo: 'bg-indigo-100 text-indigo-600',
      orange: 'bg-orange-100 text-orange-600',
      pink: 'bg-pink-100 text-pink-600',
      emerald: 'bg-emerald-100 text-emerald-600',
      red: 'bg-red-100 text-red-600',
    };
    return colors[color] || colors.blue;
  };

  if (loading) {
    return (
      <AdminLayout title="Dashboard" subtitle="Welcome to Admin Panel">
        <div className="flex items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout title="Dashboard" subtitle="Welcome to Admin Panel">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <div className="text-red-700">{error}</div>
            <button 
              onClick={fetchDashboardData} 
              className="ml-auto px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Dashboard" subtitle="Welcome to Admin Panel - System Overview">
      <div className="space-y-6">
        {/* Refresh Button */}
        <div className="flex justify-end">
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Data
          </button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card, idx) => (
            <div key={idx} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 ${getColorClasses(card.color)} rounded-lg flex items-center justify-center`}>
                  <card.icon className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-900">{card.value.toLocaleString()}</h3>
              <p className="text-sm text-gray-500 mt-1">{card.label}</p>
            </div>
          ))}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Publications Trend - Placeholder */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              Publications Overview
            </h3>
            <div className="flex items-center justify-center h-64 text-gray-400">
              Total Publications: {stats?.total_publications || 0}
            </div>
          </div>

          {/* User Distribution */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <PieChart className="w-5 h-5 text-purple-600" />
              User Distribution
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <RePieChart>
                <Pie
                  data={[
                    { name: 'Researchers', value: stats?.total_researchers || 0 },
                    { name: 'Lab Managers', value: stats?.total_laboratories || 0 },
                    { name: 'Team Leaders', value: stats?.total_teams || 0 },
                    { name: 'Institution Directors', value: stats?.total_institutions || 0 },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {[0, 1, 2, 3].map((index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Lists */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Laboratories */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-orange-600" />
                Laboratories
              </h3>
            </div>
            <div className="divide-y divide-gray-200">
              {topLaboratories.map((lab, idx) => (
                <div key={lab.id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{lab.name}</p>
                    </div>
                    <span className="text-xs font-medium text-green-600">#{idx + 1}</span>
                  </div>
                </div>
              ))}
              {topLaboratories.length === 0 && (
                <div className="px-6 py-8 text-center text-gray-400">No data available</div>
              )}
            </div>
          </div>

          {/* Top Researchers */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-600" />
                Top Researchers
              </h3>
            </div>
            <div className="divide-y divide-gray-200">
              {topResearchers.map((researcher, idx) => (
                <div key={researcher.id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{researcher.name}</p>
                      <p className="text-xs text-gray-500">H-Index: {researcher.value}</p>
                    </div>
                    <span className="text-xs font-medium text-green-600">#{idx + 1}</span>
                  </div>
                </div>
              ))}
              {topResearchers.length === 0 && (
                <div className="px-6 py-8 text-center text-gray-400">No data available</div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 hover:shadow-md transition-all text-center">
            <Users className="w-6 h-6 text-blue-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-900">Manage Users</p>
          </button>
          <button className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 hover:shadow-md transition-all text-center">
            <FileText className="w-6 h-6 text-green-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-900">Publications</p>
          </button>
          <button className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 hover:shadow-md transition-all text-center">
            <Building2 className="w-6 h-6 text-purple-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-900">Institutions</p>
          </button>
          <button className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 hover:shadow-md transition-all text-center">
            <Download className="w-6 h-6 text-orange-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-900">Reports</p>
          </button>
        </div>
      </div>
    </AdminLayout>
  );
};