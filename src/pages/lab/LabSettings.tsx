// pages/laboratory/LabSettings.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LabSidebar } from '../../components/layout/labsidebar';
import {
  Building2,
  Save,
  Loader,
  CheckCircle,
  AlertCircle,
  Globe,
  Bell,
  Shield,
  Trash2,
  X
} from 'lucide-react';
import * as API from '../../services/api';
import axios from 'axios';

interface LaboratoryData {
  ID: number;
  name: string;
  description: string;
  institution?: {
    id: number;
    name: string;
  };
  institution_name?: string;
  website?: string;
  created_at?: string;
  updated_at?: string;
}

export const LabSettings: React.FC = () => {
  const { labId } = useParams<{ labId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'notifications' | 'danger'>('general');
  
  const [labData, setLabData] = useState<LaboratoryData>({
    ID: 0,
    name: '',
    description: '',
    website: '',
  });

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    website: '',
  });

  const [institutionName, setInstitutionName] = useState<string>('');

  // États pour les notifications
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    teamUpdates: true,
    publicationAlerts: true,
    memberActivity: false,
  });

  useEffect(() => {
    fetchLabData();
    loadNotificationSettings();
  }, [labId]);

  const loadNotificationSettings = () => {
    const saved = localStorage.getItem('labNotificationSettings');
    if (saved) {
      try {
        setNotificationSettings(JSON.parse(saved));
      } catch (e) {
        console.warn('Failed to parse notification settings');
      }
    }
  };

  const fetchLabData = async () => {
    setLoading(true);
    try {
      const currentLabId = labId || localStorage.getItem('labId');
      
      if (!currentLabId) {
        setError('No laboratory found');
        setLoading(false);
        return;
      }

      // Récupérer les données du laboratoire
      const labRes = await API.getLaboratory(Number(currentLabId));
      const data = labRes.data;
      
      console.log('Lab data:', data);
      
      setLabData(data);
      setFormData({
        name: data.name || '',
        description: data.description || '',
        website: data.website || '',
      });

      // Extraire le nom de l'institution
      if (data.institution?.name) {
        setInstitutionName(data.institution.name);
      } else if (data.institution_name) {
        setInstitutionName(data.institution_name);
      } else if (data.institution) {
        setInstitutionName(String(data.institution));
      }

    } catch (err: any) {
      console.error('Error fetching lab data:', err);
      setError('Failed to load laboratory data');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGeneral = async () => {
    if (!formData.name.trim()) {
      setError('Laboratory name is required');
      return;
    }

    setSaving(true);
    setError(null);
    
    try {
      const currentLabId = labId || localStorage.getItem('labId');
      
      await axios.patch(`/api/laboratories/${currentLabId}/`, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        website: formData.website.trim(),
      });

      setSuccessMessage('Laboratory settings saved successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
      
      // Rafraîchir les données
      await fetchLabData();
    } catch (err: any) {
      console.error('Error saving lab data:', err);
      setError(err.response?.data?.error || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async () => {
    setSaving(true);
    try {
      localStorage.setItem('labNotificationSettings', JSON.stringify(notificationSettings));
      setSuccessMessage('Notification preferences saved');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError('Failed to save notification settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLaboratory = async () => {
    const confirmed = window.confirm(
      'Are you absolutely sure you want to delete this laboratory?\n\n' +
      'This action cannot be undone. All teams, members, and data associated with this laboratory will be permanently deleted.'
    );
    
    if (!confirmed) return;
    
    const doubleConfirmed = window.confirm(
      'Please confirm again. This will permanently delete the laboratory and all its data.'
    );
    
    if (!doubleConfirmed) return;
    
    setSaving(true);
    try {
      const currentLabId = labId || localStorage.getItem('labId');
      await axios.delete(`/api/laboratories/${currentLabId}/`);
      
      localStorage.removeItem('labId');
      navigate('/lab-leader/dashboard');
    } catch (err: any) {
      console.error('Error deleting laboratory:', err);
      setError(err.response?.data?.error || 'Failed to delete laboratory');
      setSaving(false);
    }
  };

  const currentLabId = labId || localStorage.getItem('labId') || '';

  if (loading) {
    return (
      <div className="flex">
        <LabSidebar labId={currentLabId} />
        <div className="flex-1 ml-64 flex items-center justify-center h-screen">
          <Loader className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <LabSidebar labId={currentLabId} />
      
      <div className="flex-1 ml-64 p-8 bg-gray-50 min-h-screen">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Laboratory Settings</h1>
          <p className="text-gray-600">Manage your laboratory preferences and configuration</p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
            <div className="bg-green-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              {successMessage}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-700">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto">
              <X className="w-4 h-4 text-red-500" />
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-gray-200">
            <nav className="flex gap-8 px-6">
              <button
                onClick={() => setActiveTab('general')}
                className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'general'
                    ? 'border-emerald-600 text-emerald-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Building2 className="w-4 h-4 inline mr-2" />
                General
              </button>
              <button
                onClick={() => setActiveTab('notifications')}
                className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'notifications'
                    ? 'border-emerald-600 text-emerald-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Bell className="w-4 h-4 inline mr-2" />
                Notifications
              </button>
              <button
                onClick={() => setActiveTab('danger')}
                className={`py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'danger'
                    ? 'border-red-600 text-red-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Shield className="w-4 h-4 inline mr-2" />
                Danger Zone
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {/* General Settings */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Laboratory Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      placeholder="e.g., Computer Science Laboratory"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Building2 className="w-4 h-4 inline mr-1" />
                      Institution
                    </label>
                    <input
                      type="text"
                      value={institutionName}
                      disabled
                      className="w-full px-4 py-2 border border-gray-200 bg-gray-100 rounded-lg text-gray-600 cursor-not-allowed"
                      placeholder="Institution name"
                    />
                    <p className="text-xs text-gray-500 mt-1">Institution cannot be changed</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      placeholder="Brief description of the laboratory..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Globe className="w-4 h-4 inline mr-1" />
                      Website
                    </label>
                    <input
                      type="url"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      placeholder="https://..."
                    />
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSaveGeneral}
                    disabled={saving}
                    className="px-6 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Notifications Settings */}
            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Notification Preferences</h3>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div>
                      <p className="font-medium text-gray-900">Email Notifications</p>
                      <p className="text-sm text-gray-500">Receive important updates via email</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.emailNotifications}
                        onChange={(e) => setNotificationSettings({
                          ...notificationSettings,
                          emailNotifications: e.target.checked
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div>
                      <p className="font-medium text-gray-900">Team Updates</p>
                      <p className="text-sm text-gray-500">Get notified when teams are created or modified</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.teamUpdates}
                        onChange={(e) => setNotificationSettings({
                          ...notificationSettings,
                          teamUpdates: e.target.checked
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div>
                      <p className="font-medium text-gray-900">Publication Alerts</p>
                      <p className="text-sm text-gray-500">Notifications about new publications</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.publicationAlerts}
                        onChange={(e) => setNotificationSettings({
                          ...notificationSettings,
                          publicationAlerts: e.target.checked
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div>
                      <p className="font-medium text-gray-900">Member Activity</p>
                      <p className="text-sm text-gray-500">Track member additions and removals</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.memberActivity}
                        onChange={(e) => setNotificationSettings({
                          ...notificationSettings,
                          memberActivity: e.target.checked
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSaveNotifications}
                    disabled={saving}
                    className="px-6 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Preferences
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Danger Zone */}
            {activeTab === 'danger' && (
              <div className="space-y-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-red-800 mb-2 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Delete Laboratory
                  </h3>
                  <p className="text-red-700 mb-4">
                    Once you delete a laboratory, there is no going back. Please be certain.
                    This will permanently delete the laboratory and all associated data including:
                  </p>
                  <ul className="list-disc list-inside text-red-700 mb-6 space-y-1">
                    <li>All teams within this laboratory</li>
                    <li>All team members and their associations</li>
                    <li>All laboratory settings and configurations</li>
                  </ul>
                  <button
                    onClick={handleDeleteLaboratory}
                    className="px-6 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete this laboratory
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};