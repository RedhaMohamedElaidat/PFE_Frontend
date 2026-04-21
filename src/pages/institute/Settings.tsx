// pages/institution/InstitutionSettings.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Settings,
  Building2,
  MapPin,
  User,
  Bell,
  Shield,
  Key,
  Eye,
  EyeOff,
  Save,
  Loader,
  AlertCircle,
  RefreshCw,
  Trash2,
  HelpCircle,
  Moon,
  Sun,
  Monitor,
  CheckCircle,
  AlertTriangle,
  Download,
  FileText,
  Trophy,
  TrendingUp,
  Users,
  Award,
  BookOpen,
  Database
} from 'lucide-react';
import API from '../../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface InstitutionInfo {
  id: number;
  name: string;
  type: string;
  type_display: string;
  description: string;
  website: string;
  ville?: {
    id: number;
    name: string;
    wilaya?: {
      id: number;
      name: string;
      country?: {
        id: number;
        name: string;
      };
    };
  };
}

interface Laboratory {
  id: number;
  name: string;
  manager: string;
  publications: number;
  citations: number;
  researchers: number;
  teams: number;
  h_index_avg: number;
}

interface Team {
  id: number;
  name: string;
  laboratory: string;
  members_count: number;
  publications: number;
  citations: number;
  avg_h_index: number;
  team_leader: string | null;
}

interface Researcher {
  id: number;
  name: string;
  h_index: number;
  research_field: string;
  publication_count: number;
  laboratory: string;
}

interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
}

export const InstitutionSettings: React.FC = () => {
  const navigate = useNavigate();
  const { institutionId } = useParams<{ institutionId: string }>();
  
  const [institutionInfo, setInstitutionInfo] = useState<InstitutionInfo | null>(null);
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [researchers, setResearchers] = useState<Researcher[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'general' | 'profile' | 'security' | 'notifications' | 'data' | 'preferences'>('general');
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    website: '',
    address: ''
  });
  
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  
  const [notificationSettings, setNotificationSettings] = useState({
    email_notifications: true,
    publication_alerts: true,
    collaboration_requests: true,
    team_updates: true,
    monthly_reports: true,
    marketing_emails: false
  });
  
  const [preferences, setPreferences] = useState({
    theme: 'light',
    language: 'fr',
    date_format: 'DD/MM/YYYY',
    items_per_page: 10
  });

  useEffect(() => {
    fetchData();
    fetchUserProfile();
  }, [institutionId]);

  const fetchData = async () => {
  setLoading(true);
  setError(null);
  
  try {
    // Fetch institution info
    const instResponse = await API.get(`/institutions/institutions/${institutionId}/`);
    setInstitutionInfo(instResponse.data);
    
    // ✅ Fetch institution address separately
    let fullAddress = 'No address information';
    try {
      const addressResponse = await API.get(`/institutions/institutions/${institutionId}/address/`);
      fullAddress = addressResponse.data.full_address;
    } catch (err) {
      console.log('Could not fetch address, using fallback');
      // Fallback: construire l'adresse depuis les données de l'institution
      if (instResponse.data.ville) {
        fullAddress = instResponse.data.ville.name;
        if (instResponse.data.ville.wilaya) {
          fullAddress += `, ${instResponse.data.ville.wilaya.name}`;
          if (instResponse.data.ville.wilaya.country) {
            fullAddress += `, ${instResponse.data.ville.wilaya.country.name}`;
          }
        }
      }
    }
    
    setFormData({
      name: instResponse.data.name || '',
      description: instResponse.data.description || '',
      website: instResponse.data.website || '',
      address: fullAddress
    });
    
    // Fetch dashboard data
    const dashboardResponse = await API.get(`/institutions/institutions/${institutionId}/dashboard/`);
    setLaboratories(dashboardResponse.data.laboratories || []);
    setResearchers(dashboardResponse.data.top_researchers || []);
    
    // Fetch teams
    try {
      const teamsResponse = await API.get(`/institutions/institutions/${institutionId}/teams/`);
      setTeams(teamsResponse.data || []);
    } catch (err) {
      console.error('Error fetching teams:', err);
    }
    
  } catch (err: any) {
    console.error('Error fetching data:', err);
    setError(err.response?.data?.error || 'Unable to load settings');
  } finally {
    setLoading(false);
  }
};

  const fetchUserProfile = async () => {
    try {
      const response = await API.get('/users/users/me/');
      setUserProfile(response.data);
    } catch (err) {
      console.error('Error fetching user profile:', err);
    }
  };

  const handleSaveGeneral = async () => {
  setSaving(true);
  setError(null);
  
  try {
    // First, check if user is an institution director
    const checkResponse = await API.get('/users/institution-director-check/');
    if (!checkResponse.data.is_institution_director) {
      setError('You do not have permission to update this institution');
      return;
    }
    
    // Verify the director is assigned to THIS institution
    if (checkResponse.data.institution_id !== parseInt(institutionId!)) {
      setError('You can only update your own institution');
      return;
    }
    
    // Proceed with update
    await API.patch(`/institutions/institutions/${institutionId}/`, {
      name: formData.name,
      description: formData.description,
      website: formData.website
    });
    
    setSuccessMessage('Institution information updated successfully');
    setTimeout(() => setSuccessMessage(null), 3000);
    fetchData();
    
  } catch (err: any) {
    if (err.response?.status === 403) {
      setError('You don\'t have permission to update this institution');
    } else {
      setError(err.response?.data?.error || 'Failed to update institution');
    }
  } finally {
    setSaving(false);
  }
};

  const handleChangePassword = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
        setPasswordError('You must be logged in to change your password');
        return;
    }
    
    if (passwordData.new_password !== passwordData.confirm_password) {
        setPasswordError('New passwords do not match');
        return;
    }
    
    if (passwordData.new_password.length < 8) {
        setPasswordError('Password must be at least 8 characters');
        return;
    }
    
    setPasswordError(null);
    setSaving(true);
    
    try {
        // Use ONLY ONE API call - the correct one with /api/users/change-password/
        await API.put('/users/change-password/', {
            old_password: passwordData.current_password,  // Note: field name is 'old_password', not 'current_password'
            new_password: passwordData.new_password
        });
        
        setPasswordSuccess('Password changed successfully');
        setPasswordData({
            current_password: '',
            new_password: '',
            confirm_password: ''
        });
        setTimeout(() => setPasswordSuccess(null), 3000);
        
    } catch (err: any) {
        if (err.response?.status === 401) {
            // Token expired, try to refresh
            try {
                const refreshToken = localStorage.getItem('refresh_token');
                const response = await API.post('/api/users/token/refresh/', {
                    refresh: refreshToken
                });
                localStorage.setItem('access_token', response.data.access);
                // Retry the password change
                await API.put('/api/users/change-password/', {
                    old_password: passwordData.current_password,
                    new_password: passwordData.new_password
                });
                setPasswordSuccess('Password changed successfully');
                setPasswordData({
                    current_password: '',
                    new_password: '',
                    confirm_password: ''
                });
            } catch (refreshError) {
                setPasswordError('Session expired. Please login again.');
                // Optionally redirect to login
                // navigate('/login');
            }
        } else {
            setPasswordError(err.response?.data?.old_password?.[0] || err.response?.data?.error || 'Failed to change password');
        }
    } finally {
        setSaving(false);
    }
};

  const handleSaveNotifications = async () => {
    setSaving(true);
    try {
      await API.post('/users/notification-settings/', notificationSettings);
      setSuccessMessage('Notification settings saved');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError('Failed to save notification settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      await API.post('/users/preferences/', preferences);
      setSuccessMessage('Preferences saved');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });
      
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      
      // ==================== PAGE 1: COUVERTURE ====================
      doc.setFillColor(59, 130, 246);
      doc.rect(0, 0, pageWidth, 40, 'F');
      
      doc.setFontSize(32);
      doc.setTextColor(255, 255, 255);
      doc.text('INSTITUTION REPORT', pageWidth / 2, 25, { align: 'center' });
      
      doc.setFontSize(24);
      doc.setTextColor(40, 40, 40);
      doc.text(institutionInfo?.name || 'Institution Report', pageWidth / 2, 70, { align: 'center' });
      
      doc.setFontSize(14);
      doc.setTextColor(100, 100, 100);
      doc.text(`Report Type: Complete Institution Analysis`, pageWidth / 2, 90, { align: 'center' });
      doc.text(`Generated Date: ${new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}`, pageWidth / 2, 100, { align: 'center' });
      
      doc.setFontSize(12);
      doc.setTextColor(59, 130, 246);
      doc.text(institutionInfo?.ville?.wilaya?.country?.name || 'Algeria', pageWidth / 2, 115, { align: 'center' });
      
      // ==================== PAGE 2: EXECUTIVE SUMMARY ====================
      doc.addPage();
      
      doc.setFillColor(59, 130, 246);
      doc.rect(0, 0, 8, pageHeight, 'F');
      
      doc.setFontSize(22);
      doc.setTextColor(40, 40, 40);
      doc.text('Executive Summary', 20, 30);
      
      doc.setFontSize(11);
      doc.setTextColor(80, 80, 80);
      
      const summaryText = `This report provides a comprehensive analysis of ${institutionInfo?.name || 'the institution'}, 
covering key performance metrics across laboratories, research teams, and individual researchers. 
The data presented includes publication outputs, citation impact, collaboration networks, 
and research productivity indicators.`;
      
      const splitText = doc.splitTextToSize(summaryText, pageWidth - 40);
      doc.text(splitText, 20, 50);
      
      const totalPublications = laboratories.reduce((sum, lab) => sum + lab.publications, 0);
      const totalCitations = laboratories.reduce((sum, lab) => sum + lab.citations, 0);
      const totalResearchers = laboratories.reduce((sum, lab) => sum + lab.researchers, 0);
      const totalTeams = teams.length;
      const avgHIndex = laboratories.length > 0 
        ? laboratories.reduce((sum, lab) => sum + lab.h_index_avg, 0) / laboratories.length 
        : 0;
      
      const metrics = [
        { label: 'Laboratories', value: laboratories.length, color: [59, 130, 246] },
        { label: 'Research Teams', value: totalTeams, color: [139, 92, 246] },
        { label: 'Researchers', value: totalResearchers, color: [16, 185, 129] },
        { label: 'Publications', value: totalPublications.toLocaleString(), color: [245, 158, 11] },
        { label: 'Citations', value: totalCitations.toLocaleString(), color: [239, 68, 68] },
        { label: 'Avg H-Index', value: avgHIndex.toFixed(1), color: [168, 85, 247] },
      ];
      
      let startY = 90;
      metrics.forEach((metric, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = 20 + (col * 65);
        const y = startY + (row * 45);
        
        doc.setFillColor(245, 245, 245);
        doc.roundedRect(x, y, 60, 35, 5, 5, 'F');
        doc.setFillColor(metric.color[0], metric.color[1], metric.color[2]);
        doc.roundedRect(x, y, 60, 8, 5, 5, 'F');
        
        doc.setFontSize(18);
        doc.setTextColor(40, 40, 40);
        doc.text(metric.value.toString(), x + 30, y + 22, { align: 'center' });
        
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.text(metric.label, x + 30, y + 32, { align: 'center' });
      });
      
      // ==================== PAGE 3: LABORATORIES DETAIL ====================
      doc.addPage();
      
      doc.setFillColor(59, 130, 246);
      doc.rect(0, 0, 8, pageHeight, 'F');
      
      doc.setFontSize(22);
      doc.setTextColor(40, 40, 40);
      doc.text('Laboratories Analysis', 20, 30);
      
      doc.setFontSize(11);
      doc.setTextColor(80, 80, 80);
      doc.text(`Total Laboratories: ${laboratories.length}`, 20, 50);
      
      const sortedLabs = [...laboratories].sort((a, b) => b.publications - a.publications);
      const labsTableData = sortedLabs.map((lab, idx) => [
        `${idx + 1}`,
        lab.name,
        lab.manager,
        lab.publications.toLocaleString(),
        lab.citations.toLocaleString(),
        lab.researchers.toString(),
        lab.h_index_avg.toFixed(1),
      ]);
      
      autoTable(doc, {
        startY: 60,
        head: [['Rank', 'Laboratory', 'Director', 'Pubs', 'Citations', 'Researchers', 'H-Index']],
        body: labsTableData,
        theme: 'striped',
        headStyles: {
          fillColor: [59, 130, 246],
          textColor: 255,
          fontStyle: 'bold',
          halign: 'center',
        },
        styles: {
          fontSize: 8,
          cellPadding: 3,
          halign: 'center',
        },
        columnStyles: {
          0: { cellWidth: 15 },
          1: { cellWidth: 50, halign: 'left' },
          2: { cellWidth: 45, halign: 'left' },
          3: { cellWidth: 25 },
          4: { cellWidth: 30 },
          5: { cellWidth: 25 },
          6: { cellWidth: 25 },
        },
        margin: { left: 15, right: 15 },
      });
      
      if (sortedLabs.length > 0) {
        const topLab = sortedLabs[0];
        const finalY = (doc as any).lastAutoTable?.finalY || 100;
        
        doc.setFillColor(254, 243, 199);
        doc.roundedRect(15, finalY + 10, pageWidth - 30, 35, 5, 5, 'F');
        
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        doc.text('[TOP] Top Performing Laboratory', 25, finalY + 25);
        
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        doc.text(`${topLab.name} leads with ${topLab.publications.toLocaleString()} publications and ${topLab.citations.toLocaleString()} citations.`, 25, finalY + 38);
        doc.text(`Director: ${topLab.manager} | H-Index: ${topLab.h_index_avg.toFixed(1)}`, 25, finalY + 48);
      }
      
      // ==================== PAGE 4: TEAMS DETAIL ====================
      doc.addPage();
      
      doc.setFillColor(139, 92, 246);
      doc.rect(0, 0, 8, pageHeight, 'F');
      
      doc.setFontSize(22);
      doc.setTextColor(40, 40, 40);
      doc.text('Research Teams Analysis', 20, 30);
      
      doc.setFontSize(11);
      doc.setTextColor(80, 80, 80);
      doc.text(`Total Research Teams: ${teams.length}`, 20, 50);
      
      const sortedTeams = [...teams].sort((a, b) => b.publications - a.publications);
      const teamsTableData = sortedTeams.map((team, idx) => [
        `${idx + 1}`,
        team.name,
        team.laboratory,
        team.team_leader || 'N/A',
        team.members_count.toString(),
        team.publications.toLocaleString(),
        team.citations.toLocaleString(),
        team.avg_h_index.toFixed(1),
      ]);
      
      autoTable(doc, {
        startY: 60,
        head: [['Rank', 'Team Name', 'Laboratory', 'Leader', 'Members', 'Pubs', 'Citations', 'H-Index']],
        body: teamsTableData,
        theme: 'striped',
        headStyles: {
          fillColor: [139, 92, 246],
          textColor: 255,
          fontStyle: 'bold',
          halign: 'center',
        },
        styles: {
          fontSize: 7,
          cellPadding: 3,
          halign: 'center',
        },
        columnStyles: {
          0: { cellWidth: 12 },
          1: { cellWidth: 40, halign: 'left' },
          2: { cellWidth: 35, halign: 'left' },
          3: { cellWidth: 35, halign: 'left' },
          4: { cellWidth: 18 },
          5: { cellWidth: 22 },
          6: { cellWidth: 25 },
          7: { cellWidth: 20 },
        },
        margin: { left: 15, right: 15 },
      });
      
      // ==================== PAGE 5: TOP RESEARCHERS ====================
      doc.addPage();
      
      doc.setFillColor(16, 185, 129);
      doc.rect(0, 0, 8, pageHeight, 'F');
      
      doc.setFontSize(22);
      doc.setTextColor(40, 40, 40);
      doc.text('Top Researchers Analysis', 20, 30);
      
      doc.setFontSize(11);
      doc.setTextColor(80, 80, 80);
      doc.text(`Total Researchers Analyzed: ${researchers.length}`, 20, 50);
      
      const sortedResearchers = [...researchers].sort((a, b) => b.h_index - a.h_index);
      const researchersTableData = sortedResearchers.slice(0, 20).map((researcher, idx) => [
        `${idx + 1}`,
        researcher.name,
        researcher.research_field,
        researcher.publication_count.toLocaleString(),
        researcher.h_index.toString(),
        researcher.laboratory,
      ]);
      
      autoTable(doc, {
        startY: 60,
        head: [['Rank', 'Researcher', 'Research Field', 'Publications', 'H-Index', 'Laboratory']],
        body: researchersTableData,
        theme: 'striped',
        headStyles: {
          fillColor: [16, 185, 129],
          textColor: 255,
          fontStyle: 'bold',
          halign: 'center',
        },
        styles: {
          fontSize: 8,
          cellPadding: 3,
          halign: 'center',
        },
        columnStyles: {
          0: { cellWidth: 15 },
          1: { cellWidth: 50, halign: 'left' },
          2: { cellWidth: 45, halign: 'left' },
          3: { cellWidth: 25 },
          4: { cellWidth: 20 },
          5: { cellWidth: 40, halign: 'left' },
        },
        margin: { left: 15, right: 15 },
      });
      
      if (sortedResearchers.length > 0) {
        const finalY = (doc as any).lastAutoTable?.finalY || 100;
        
        doc.setFontSize(14);
        doc.setTextColor(40, 40, 40);
        doc.text('[TOP 3] Top Researchers', 20, finalY + 20);
        
        const medals = ['[1st]', '[2nd]', '[3rd]'];
        for (let i = 0; i < Math.min(3, sortedResearchers.length); i++) {
          const r = sortedResearchers[i];
          const y = finalY + 35 + (i * 20);
          
          doc.setFontSize(11);
          doc.text(`${medals[i]} #${i + 1}: ${r.name}`, 25, y);
          doc.setFontSize(9);
          doc.setTextColor(100, 100, 100);
          doc.text(`H-Index: ${r.h_index} | Publications: ${r.publication_count} | Field: ${r.research_field}`, 25, y + 5);
        }
      }
      
      // ==================== PAGE 6: RECOMMENDATIONS ====================
      doc.addPage();
      
      doc.setFillColor(245, 158, 11);
      doc.rect(0, 0, 8, pageHeight, 'F');
      
      doc.setFontSize(22);
      doc.setTextColor(40, 40, 40);
      doc.text('Recommendations', 20, 30);
      
      const recommendations = [
        { priority: 'High', action: 'Increase international collaborations', impact: '+30% publications' },
        { priority: 'High', action: 'Recruit experts in emerging fields', impact: '+25% H-Index' },
        { priority: 'Medium', action: 'Target high-impact journals', impact: '+40% citations' },
        { priority: 'Medium', action: 'Organize international workshops', impact: '+15 collaborations' },
        { priority: 'Low', action: 'Enhance internal team collaborations', impact: '+20% productivity' },
      ];
      
      const recommendationsData = recommendations.map(rec => [
        rec.priority,
        rec.action,
        rec.impact,
      ]);
      
      autoTable(doc, {
        startY: 50,
        head: [['Priority', 'Recommended Action', 'Expected Impact']],
        body: recommendationsData,
        theme: 'striped',
        headStyles: {
          fillColor: [245, 158, 11],
          textColor: 255,
          fontStyle: 'bold',
        },
        styles: {
          fontSize: 10,
          cellPadding: 6,
        },
        columnStyles: {
          0: { cellWidth: 30, halign: 'center' },
          1: { cellWidth: 80 },
          2: { cellWidth: 50, halign: 'center' },
        },
        margin: { left: 15, right: 15 },
      });
      
      // Footer for all pages
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 20, pageHeight - 10);
        doc.text(`Confidential - ${institutionInfo?.name || 'Institution'} Internal Report`, 15, pageHeight - 10);
      }
      
      doc.save(`institution_complete_report_${institutionInfo?.name?.replace(/\s+/g, '_') || 'report'}_${new Date().toISOString().split('T')[0]}.pdf`);
      
      setSuccessMessage('Complete PDF report generated successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
      
    } catch (err) {
      console.error('Error generating PDF:', err);
      setError('Failed to generate PDF report');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {successMessage && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className="bg-green-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            {successMessage}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Settings className="w-6 h-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
            </div>
            <p className="text-gray-500 text-sm">Manage your institution settings and preferences</p>
          </div>
          <button onClick={fetchData} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Settings Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-200 overflow-x-auto">
          <button onClick={() => setActiveTab('general')} className={`px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'general' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
            <Building2 className="w-4 h-4" /> General
          </button>
          <button onClick={() => setActiveTab('profile')} className={`px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'profile' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
            <User className="w-4 h-4" /> Profile
          </button>
          <button onClick={() => setActiveTab('security')} className={`px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'security' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
            <Shield className="w-4 h-4" /> Security
          </button>
          <button onClick={() => setActiveTab('notifications')} className={`px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'notifications' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
            <Bell className="w-4 h-4" /> Notifications
          </button>
          <button onClick={() => setActiveTab('data')} className={`px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'data' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
            <Database className="w-4 h-4" /> Data
          </button>
          <button onClick={() => setActiveTab('preferences')} className={`px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'preferences' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
            <Monitor className="w-4 h-4" /> Preferences
          </button>
        </div>

        {/* General Settings */}
        {activeTab === 'general' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Institution Information</h3>
            
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-700">{error}</div>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Institution Name <span className="text-red-500">*</span></label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={4} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none" placeholder="Brief description of your institution..." />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Website</label>
                <input type="url" value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="https://..." />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="text" value={formData.address} readOnly className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl bg-gray-50 text-gray-600" />
                </div>
                <p className="text-xs text-gray-500 mt-1">Address: City, Wilaya, Country (managed by system)</p>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
              <button onClick={fetchData} className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={handleSaveGeneral} disabled={saving} className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md disabled:opacity-50 flex items-center gap-2">
                {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes
              </button>
            </div>
          </div>
        )}

        {/* Profile Settings */}
        {activeTab === 'profile' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Your Profile</h3>
            
            <div className="flex items-start gap-6 mb-6 pb-6 border-b border-gray-200">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-2xl font-bold shadow-lg">
                {userProfile?.full_name?.charAt(0).toUpperCase() || userProfile?.username?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex-1">
                <h4 className="text-xl font-semibold text-gray-900">{userProfile?.full_name || userProfile?.username}</h4>
                <p className="text-gray-500">{userProfile?.email}</p>
                <p className="text-sm text-blue-600 mt-1">Institution Director</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div><label className="block text-sm font-medium text-gray-700 mb-1.5">First Name</label><input type="text" value={userProfile?.first_name || ''} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-gray-50" disabled /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Last Name</label><input type="text" value={userProfile?.last_name || ''} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-gray-50" disabled /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Username</label><input type="text" value={userProfile?.username || ''} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-gray-50" disabled /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label><input type="email" value={userProfile?.email || ''} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-gray-50" disabled /></div>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mt-6">
              <div className="flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-yellow-800">Profile information is managed by the system administrator. Contact support if you need to update your personal information.</p>
              </div>
            </div>
          </div>
        )}

        {/* Security Settings */}
        {activeTab === 'security' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Security</h3>
            
            <div className="mb-8">
              <h4 className="text-md font-medium text-gray-900 mb-4 flex items-center gap-2"><Key className="w-5 h-5 text-blue-600" /> Change Password</h4>
              
              {passwordError && <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2"><AlertCircle className="w-4 h-4 text-red-600 mt-0.5" /><p className="text-sm text-red-700">{passwordError}</p></div>}
              {passwordSuccess && <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-start gap-2"><CheckCircle className="w-4 h-4 text-green-600 mt-0.5" /><p className="text-sm text-green-700">{passwordSuccess}</p></div>}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
                  <div className="relative">
                    <input type={showCurrentPassword ? 'text' : 'password'} value={passwordData.current_password} onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10" placeholder="Enter current password" />
                    <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2">{showCurrentPassword ? <EyeOff className="w-4 h-4 text-gray-400" /> : <Eye className="w-4 h-4 text-gray-400" />}</button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
                  <div className="relative">
                    <input type={showNewPassword ? 'text' : 'password'} value={passwordData.new_password} onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10" placeholder="Enter new password (min 8 characters)" />
                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2">{showNewPassword ? <EyeOff className="w-4 h-4 text-gray-400" /> : <Eye className="w-4 h-4 text-gray-400" />}</button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password</label>
                  <div className="relative">
                    <input type={showConfirmPassword ? 'text' : 'password'} value={passwordData.confirm_password} onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10" placeholder="Confirm new password" />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2">{showConfirmPassword ? <EyeOff className="w-4 h-4 text-gray-400" /> : <Eye className="w-4 h-4 text-gray-400" />}</button>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end mt-6">
                <button onClick={handleChangePassword} disabled={saving || !passwordData.current_password || !passwordData.new_password} className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md disabled:opacity-50 flex items-center gap-2">
                  {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />} Update Password
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Notifications */}
        {activeTab === 'notifications' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Notification Preferences</h3>
            <div className="space-y-4">
              {Object.entries(notificationSettings).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between py-3 border-b border-gray-100">
                  <div>
                    <p className="font-medium text-gray-900">{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
                    <p className="text-sm text-gray-500">Receive notifications for {key.replace(/_/g, ' ')}</p>
                  </div>
                  <button onClick={() => setNotificationSettings({ ...notificationSettings, [key]: !value })} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${value ? 'bg-blue-600' : 'bg-gray-300'}`}>
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-end mt-6 pt-4 border-t border-gray-200">
              <button onClick={handleSaveNotifications} disabled={saving} className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md disabled:opacity-50 flex items-center gap-2">
                {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Preferences
              </button>
            </div>
          </div>
        )}

        {/* Data Management */}
        {activeTab === 'data' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Data Management</h3>
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1"><FileText className="w-5 h-5 text-blue-600" /><h4 className="font-medium text-blue-900">Export PDF Report</h4></div>
                    <p className="text-sm text-blue-700">Generate a comprehensive PDF report of your institution</p>
                    <p className="text-xs text-blue-600 mt-1">Includes laboratories, teams, researchers, and key metrics</p>
                  </div>
                  <button onClick={handleExportPDF} disabled={exporting} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50">
                    {exporting ? <Loader className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Export PDF
                  </button>
                </div>
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <div className="flex items-start justify-between">
                  <div><div className="flex items-center gap-2 mb-1"><Trash2 className="w-5 h-5 text-yellow-600" /><h4 className="font-medium text-yellow-900">Clear Cache</h4></div><p className="text-sm text-yellow-700">Clear cached data to free up space and refresh the application</p></div>
                  <button className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm hover:bg-yellow-700 transition-colors flex items-center gap-2"><Trash2 className="w-4 h-4" /> Clear Cache</button>
                </div>
              </div>
              
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-start justify-between">
                  <div><div className="flex items-center gap-2 mb-1"><AlertTriangle className="w-5 h-5 text-red-600" /><h4 className="font-medium text-red-900">Delete Institution</h4></div><p className="text-sm text-red-700">Permanently delete this institution and all associated data</p><p className="text-xs text-red-600 mt-1">This action cannot be undone</p></div>
                  <button className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-colors flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Delete</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Preferences */}
        {activeTab === 'preferences' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Preferences</h3>
            <div className="space-y-6">
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Theme</label><div className="flex gap-3">
                <button onClick={() => setPreferences({ ...preferences, theme: 'light' })} className={`flex-1 p-4 border-2 rounded-xl text-center transition-all ${preferences.theme === 'light' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}><Sun className="w-6 h-6 mx-auto mb-2 text-yellow-500" /><span className="text-sm font-medium">Light</span></button>
                <button onClick={() => setPreferences({ ...preferences, theme: 'dark' })} className={`flex-1 p-4 border-2 rounded-xl text-center transition-all ${preferences.theme === 'dark' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}><Moon className="w-6 h-6 mx-auto mb-2 text-gray-700" /><span className="text-sm font-medium">Dark</span></button>
                <button onClick={() => setPreferences({ ...preferences, theme: 'system' })} className={`flex-1 p-4 border-2 rounded-xl text-center transition-all ${preferences.theme === 'system' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}><Monitor className="w-6 h-6 mx-auto mb-2 text-gray-500" /><span className="text-sm font-medium">System</span></button>
              </div></div>
              
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Language</label><select value={preferences.language} onChange={(e) => setPreferences({ ...preferences, language: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></div>
              
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Date Format</label><select value={preferences.date_format} onChange={(e) => setPreferences({ ...preferences, date_format: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option value="DD/MM/YYYY">DD/MM/YYYY</option><option value="MM/DD/YYYY">MM/DD/YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option></select></div>
              
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Items per page</label><select value={preferences.items_per_page} onChange={(e) => setPreferences({ ...preferences, items_per_page: parseInt(e.target.value) })} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option value={10}>10 items per page</option><option value={25}>25 items per page</option><option value={50}>50 items per page</option><option value={100}>100 items per page</option></select></div>
            </div>
            <div className="flex justify-end mt-6 pt-4 border-t border-gray-200">
              <button onClick={handleSavePreferences} disabled={saving} className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md disabled:opacity-50 flex items-center gap-2">
                {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Preferences
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};