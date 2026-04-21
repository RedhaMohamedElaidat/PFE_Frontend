import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Auth Pages
import { Register } from '../pages/auth/register';
import { Login } from '../pages/auth/login';

// Researcher Pages
import { Dashboard } from '../pages/researcher/dashboard';
import { Publications } from '../pages/researcher/publications';
import { Collaboration } from '../pages/researcher/collaboration';
import { Settings } from '../pages/researcher/settings';

// Team Leader Pages
import { TeamDashboard } from '../pages/team/teamdashboard';
import { TeamCollaboration } from '../pages/team/teamcollaboration';
import { TeamReport } from '../pages/team/teamreport';
import { CompareTeams } from '../pages/team/compareteams';
import { TeamLeaderLogin } from '../pages/team/TeamLeaderLogin';
import { ManageMembers } from '../pages/team/managemembers';
import { TeamMembersWithPublications } from '../pages/team/TeamMembersWithPublications';
import { TeamSettings } from '../pages/team/Teamsettings';

// Lab Chief Pages
import { LabDashboard } from '../pages/lab/labdashboard';
import { ManageTeams } from '../pages/lab/manageteams';
import { LabReport } from '../pages/lab/labreport';
import { CompareLabs } from '../pages/lab/comparelabs';
import { LabCollaboration } from '../pages/lab/labcollaboration';
import { LabLeaderLogin } from '../pages/lab/LabLeaderLogin';
import { LabSettings } from '../pages/lab/LabSettings';
// Layouts
import { LabLayout } from '../components/layout/lablayout';
import { LabAIRecommendations } from '../pages/lab/labAIrecommandation';
// institut director 
import { InstitutionDashboard } from '../pages/institute/InstitutionDashboard';
import { InstitutionLayout } from '../components/institute/InstitutionLayout';
import { InstitutionLogin } from '../pages/institute/InstitutionLogin';
import {InstitutionManageLabs} from "../pages/institute/InstitutionManageLabs";
import { InstitutionManageTeams } from '../pages/institute/InstitutionManageTeams';
import { ResearchersInstitution } from '../pages/institute/ResearchersInstitution'
import {InstitutionRankings} from "../pages/institute/Ranking";
import { InstitutionSettings } from '../pages/institute/Settings';

import { AdminLogin } from '../pages/admin/AdminLogin';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminRouteGuard } from '../components/admin/AdminRouteGuard';
import { AdminUsers } from '../pages/admin/AdminUsers';
import { AdminResearchers } from '../pages/admin/AdminResearchers';

export const AppRoutes: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Researcher Routes */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/publications" element={<Publications />} />
        <Route path="/collaboration" element={<Collaboration />} />
        <Route path="/settings" element={<Settings />} />
        
        {/* Team Leader Routes */}
        <Route path="/team/dashboard" element={<TeamDashboard />} />
        <Route path="/team/collaboration" element={<TeamCollaboration />} />
        <Route path="/team/manage-members" element={<ManageMembers />} />
        <Route path="/team/report" element={<TeamReport />} />
        <Route path="/team/compare" element={<CompareTeams />} />
        <Route path="/team/members-publications" element={<TeamMembersWithPublications />} />
        <Route path="/team/settings" element={<TeamSettings />} />
        
        {/* Team Leader Authentication */}
        <Route path="/team-leader/login" element={<TeamLeaderLogin />} />
        <Route path="/team-leader/dashboard/:teamId" element={<TeamDashboard />} />
        
        {/* Lab Chief Routes - avec LabLayout */}
        <Route path="/lab/login" element={<LabLeaderLogin />} />
        <Route path="/lab-leader/dashboard/:labId" element={
          <LabLayout title="Lab Dashboard" subtitle="Overview of your laboratory">
            <LabDashboard />
          </LabLayout>
        } />
        <Route path="/lab/manage-teams" element={
          <LabLayout title="Manage Teams" subtitle="Create and manage research teams">
            <ManageTeams />
          </LabLayout>
        } />
        <Route path="/lab/teamreport" element={
          <LabLayout title="Lab Report" subtitle="Analytics and performance reports">
            <LabReport />
          </LabLayout>
        } />
        <Route path="/lab/compare" element={
          <LabLayout title="Compare Labs" subtitle="Benchmark against other laboratories">
            <CompareLabs />
          </LabLayout>
        } />
        <Route path="/lab/labcollaboration" element={
          <LabLayout title="Lab Collaboration" subtitle="Research collaboration network">
            <LabCollaboration />
          </LabLayout>
        } />
        <Route path="/lab/labAIrecommandation/:labId" element={
          <LabLayout title="AI Recommendations" subtitle="Personalized research insights">
            <LabAIRecommendations />
          </LabLayout>
        } />
        <Route path="/lab/settings" element={
          <LabLayout title="Lab Settings" subtitle="Configure laboratory settings">
            <Settings />
          </LabLayout>
        } />
        
        <Route path="/lab/LabSettings/:labId" element={<LabSettings />} />
        <Route path="/lab/LabSettings" element={<LabSettings />} />
        {/* Default Route */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        {/* Catch all - redirect to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
        <Route path="/institution/dashboard/:institutionId" element={
          <InstitutionLayout title="Tableau de bord" subtitle="Vue d'ensemble de votre institution">
            <InstitutionDashboard />
          </InstitutionLayout>
        } />
        {/* ================= INSTITUTION DIRECTOR ROUTES ================= */}
        
        {/* Login Institution Director */}
        <Route path="/institution/login" element={<InstitutionLogin />} />
        
        {/* Dashboard Institution Director - avec layout et guard */}
        <Route 
          path="/institution/dashboard/:institutionId" 
          
        />
        
        {/* Routes additionnelles pour l'institution (optionnelles) */}
        <Route 
          path="/institution/laboratories/:institutionId" 
          element={
            <InstitutionLayout title="Laboratoires" subtitle="Gérez les laboratoires de votre institution">
              <InstitutionManageLabs />
            </InstitutionLayout>
          }
          
           
        />
        <Route 
          path="/institution/teams/:institutionId" 
          element={
            <InstitutionLayout title="Équipes de recherche" subtitle="Gérez les équipes de votre institution">
              <InstitutionManageTeams />
            </InstitutionLayout>
          }
          
        />
        
        <Route 
          path="/institution/researchers/:institutionId" 
          element={
            <InstitutionLayout title="Chercheurs" subtitle="Gérez les chercheurs de votre institution">
              <ResearchersInstitution />
            </InstitutionLayout>
          }
           
        />
        
        <Route 
          path="/institution/publications/:institutionId" 
          
        />
        
        <Route 
          path="/institution/stats/:institutionId" 
          
           
        />
        
        <Route 
          path="/institution/rankings/:institutionId" 
          element={
            <InstitutionLayout title="Classements" subtitle="Visualisez les classements de votre institution">
              <InstitutionRankings />
            </InstitutionLayout>
          }
          
          
        />
        
        <Route 
          path="/institution/settings/:institutionId" 
          element={
            <InstitutionLayout title="Paramètres" subtitle="Configurez les paramètres de votre institution">
              <InstitutionSettings />
            </InstitutionLayout>
          }
          
            
        />

        {/* Redirections pour l'institution */}
        <Route path="/institution" element={<Navigate to="/institution/login" replace />} />
        <Route path="/institution/dashboard" element={<Navigate to="/institution/login" replace />} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route 
          path="/admin/dashboard" 
          element={
            <AdminRouteGuard>
              <AdminDashboard />
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="/admin/users" 
          element={
            <AdminRouteGuard>
              <AdminUsers />
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="/admin/users/active" 
          element={
            <AdminRouteGuard>
              <AdminUsers />
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="/admin/users/inactive" 
          element={
            <AdminRouteGuard>
              <AdminUsers />
            </AdminRouteGuard>
          } 
        />
        <Route 
          path="/admin/researchers" 
          element={
            <AdminRouteGuard>
              <AdminResearchers />
            </AdminRouteGuard>
          } 
        />
      </Routes>
    </BrowserRouter>
  );
};