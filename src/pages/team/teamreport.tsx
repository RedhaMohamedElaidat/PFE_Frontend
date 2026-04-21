// pages/team/TeamReport.tsx
import React, { useState, useEffect } from 'react';
import { TeamLayout } from '../../components/layout/teamlayout';
import { StatCard } from '../../components/common/statcard';
import { 
  FileText, 
  Calendar, 
  Users, 
  TrendingUp,
  Download,
  Eye,
  FileSpreadsheet,
  FileImage,
  Loader,
  AlertCircle,
  CheckCircle,
  X
} from 'lucide-react';
import { getTeamStats, getTeamMembers } from '../../services/api';
import API from '../../services/api';
import * as XLSX from 'xlsx';

interface TeamStats {
  team_name: string;
  member_count: number;
  avg_h_index: number;
  total_pubs: number;
  total_citations: number;
  leader: string | null;
}

interface TeamMember {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  h_index: number;
  research_field: string;
  publication_count: number;
}

interface Publication {
  id: number;
  title: string;
  publication_year: number;
  citation_count: number;
  journal_name: string;
}

interface ReportData {
  teamName: string;
  generatedAt: string;
  period: string;
  stats: TeamStats;
  members: TeamMember[];
  publicationsByYear: { year: number; count: number }[];
  topMembers: TeamMember[];
}

export const TeamReport: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('last-12-months');
  const [selectedType, setSelectedType] = useState('summary');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [teamId, setTeamId] = useState<number | null>(null);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [publicationsByYear, setPublicationsByYear] = useState<{ year: number; count: number }[]>([]);
  const [currentDate] = useState(new Date());

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      window.location.href = '/team-leader/login';
      return;
    }

    const user = JSON.parse(userStr);
    if (!user.is_team_leader || !user.team_id) {
      window.location.href = '/team-leader/login';
      return;
    }

    setTeamId(user.team_id);
    fetchTeamData(user.team_id);
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  const fetchTeamData = async (id: number) => {
    setLoading(true);
    try {
      const [statsResponse, membersResponse] = await Promise.all([
        getTeamStats(id),
        getTeamMembers(id)
      ]);
      
      setStats(statsResponse.data);
      setMembers(membersResponse.data);
      
      // Fetch publications by year for the team
      if (membersResponse.data && membersResponse.data.length > 0) {
        await fetchPublicationsByYear(membersResponse.data);
      }
      
    } catch (error) {
      console.error('Error fetching team data:', error);
      setErrorMessage('Impossible de charger les données de l\'équipe');
    } finally {
      setLoading(false);
    }
  };

  const fetchPublicationsByYear = async (teamMembers: TeamMember[]) => {
    try {
      const allPublications: Publication[] = [];
      
      for (const member of teamMembers) {
        try {
          const response = await API.get(`/publications/by-researcher/`, {
            params: { user_id: member.user_id }
          });
          const pubs = response.data.publications || [];
          allPublications.push(...pubs);
        } catch (err) {
          console.error(`Error fetching publications for ${member.full_name}:`, err);
        }
      }
      
      // Group by year
      const yearMap = new Map<number, number>();
      allPublications.forEach(pub => {
        if (pub.publication_year) {
          yearMap.set(pub.publication_year, (yearMap.get(pub.publication_year) || 0) + 1);
        }
      });
      
      const years = Array.from(yearMap.keys()).sort((a, b) => a - b);
      const pubByYear = years.map(year => ({
        year,
        count: yearMap.get(year) || 0
      }));
      
      setPublicationsByYear(pubByYear);
    } catch (error) {
      console.error('Error fetching publications by year:', error);
    }
  };

  const getPeriodDate = (): Date => {
    const now = new Date();
    switch (selectedPeriod) {
      case 'last-12-months':
        return new Date(now.getFullYear(), now.getMonth() - 12, now.getDate());
      case 'last-3-years':
        return new Date(now.getFullYear() - 3, now.getMonth(), now.getDate());
      default:
        return new Date(2000, 0, 1);
    }
  };

  const filterDataByPeriod = (data: any[]): any[] => {
    const periodDate = getPeriodDate();
    return data.filter(item => {
      const itemDate = new Date(item.date || item.publication_year);
      return itemDate >= periodDate;
    });
  };

  const generateReportData = (): ReportData => {
    const filteredMembers = members; // Garder tous les membres
    const topMembers = [...filteredMembers].sort((a, b) => b.h_index - a.h_index).slice(0, 5);
    
    const now = new Date();
    const formattedDate = now.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    return {
      teamName: stats?.team_name || 'Team',
      generatedAt: formattedDate,
      period: selectedPeriod.replace(/-/g, ' '),
      stats: stats!,
      members: filteredMembers,
      publicationsByYear,
      topMembers
    };
  };

  const generatePDF = async (data: ReportData) => {
    try {
      const jsPDF = (await import('jspdf')).default;
      const autoTable = (await import('jspdf-autotable')).default;
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let currentY = 20;
      
      // Title
      doc.setFontSize(20);
      doc.setTextColor(37, 99, 235);
      doc.text(`${data.teamName} - Rapport d'Équipe`, pageWidth / 2, currentY, { align: 'center' });
      
      // Metadata
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      currentY += 15;
      doc.text(`Généré: ${data.generatedAt}`, 14, currentY);
      doc.text(`Période: ${data.period}`, 14, currentY + 7);
      
      currentY += 20;
      
      // Stats Summary
      doc.setFontSize(14);
      doc.setTextColor(0, 0, 0);
      doc.text('Résumé Exécutif', 14, currentY);
      
      currentY += 8;
      const statsData = [
        ['Nombre de Membres', data.stats.member_count.toString()],
        ['Publications Totales', data.stats.total_pubs.toString()],
        ['Citations Totales', data.stats.total_citations.toString()],
        ['Indice H Moyen', data.stats.avg_h_index.toFixed(2)],
        ['Chef d\'Équipe', data.stats.leader || 'Non assigné']
      ];
      
      autoTable(doc, {
        startY: currentY,
        head: [['Métrique', 'Valeur']],
        body: statsData,
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], textColor: 255 },
        margin: { left: 14, right: 14 }
      });
      
      // Check if we need a new page
      currentY = (doc as any).lastAutoTable.finalY + 15;
      if (currentY > pageHeight - 50) {
        doc.addPage();
        currentY = 20;
      }
      
      // Top Members
      doc.setFontSize(14);
      doc.setTextColor(0, 0, 0);
      doc.text('Top 5 Membres par Indice H', 14, currentY);
      
      currentY += 8;
      const membersData = data.topMembers.map((member, idx) => [
        (idx + 1).toString(),
        member.full_name,
        member.h_index.toString(),
        member.publication_count.toString(),
        member.research_field || 'N/A'
      ]);
      
      autoTable(doc, {
        startY: currentY,
        head: [['#', 'Nom', 'Indice H', 'Publications', 'Domaine']],
        body: membersData,
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], textColor: 255 },
        margin: { left: 14, right: 14 }
      });
      
      // Check if we need a new page
      currentY = (doc as any).lastAutoTable.finalY + 15;
      if (currentY > pageHeight - 50) {
        doc.addPage();
        currentY = 20;
      }
      
      // Publications by Year
      doc.setFontSize(14);
      doc.setTextColor(0, 0, 0);
      doc.text('Publications par Année', 14, currentY);
      
      currentY += 8;
      const yearData = data.publicationsByYear.map(item => [
        item.year.toString(),
        item.count.toString()
      ]);
      
      if (yearData.length > 0) {
        autoTable(doc, {
          startY: currentY,
          head: [['Année', 'Nombre de Publications']],
          body: yearData,
          theme: 'striped',
          headStyles: { fillColor: [37, 99, 235], textColor: 255 },
          margin: { left: 14, right: 14 }
        });
      }
      
      // Check if we need a new page
      currentY = (doc as any).lastAutoTable.finalY + 15;
      if (currentY > pageHeight - 50) {
        doc.addPage();
        currentY = 20;
      }
      
      // All Members Details
      doc.setFontSize(14);
      doc.setTextColor(0, 0, 0);
      doc.text('Détails de Tous les Membres', 14, currentY);
      
      currentY += 8;
      const allMembersData = data.members.map(member => [
        member.full_name,
        member.username,
        member.email,
        member.h_index.toString(),
        member.publication_count.toString(),
        member.research_field || 'N/A'
      ]);
      
      autoTable(doc, {
        startY: currentY,
        head: [['Nom', 'Utilisateur', 'Email', 'Indice H', 'Publications', 'Domaine']],
        body: allMembersData,
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], textColor: 255 },
        margin: { left: 14, right: 14 }
      });
      
      // Save PDF
      const filename = `${data.teamName}_Rapport_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(filename);
      
      return true;
    } catch (error) {
      console.error('PDF generation error:', error);
      throw error;
    }
  };

  const generateExcel = (data: ReportData) => {
    try {
      // Summary Sheet
      const summarySheet = [
        { 'Métrique': 'Nom de l\'Équipe', 'Valeur': data.teamName },
        { 'Métrique': 'Généré le', 'Valeur': data.generatedAt },
        { 'Métrique': 'Période', 'Valeur': data.period },
        {},
        { 'Métrique': 'Nombre de Membres', 'Valeur': data.stats.member_count },
        { 'Métrique': 'Publications Totales', 'Valeur': data.stats.total_pubs },
        { 'Métrique': 'Citations Totales', 'Valeur': data.stats.total_citations },
        { 'Métrique': 'Indice H Moyen', 'Valeur': data.stats.avg_h_index.toFixed(2) },
        { 'Métrique': 'Chef d\'Équipe', 'Valeur': data.stats.leader || 'Non assigné' }
      ];
      
      // Members Sheet
      const membersSheet = data.members.map(m => ({
        'Nom Complet': m.full_name,
        'Nom d\'Utilisateur': m.username,
        'Email': m.email,
        'Indice H': m.h_index,
        'Publications': m.publication_count,
        'Domaine de Recherche': m.research_field || 'N/A'
      }));
      
      // Publications by Year Sheet
      const publicationsSheet = data.publicationsByYear.map(p => ({
        'Année': p.year,
        'Nombre de Publications': p.count
      }));
      
      // Top Members Sheet
      const topMembersSheet = data.topMembers.map((m, idx) => ({
        'Classement': idx + 1,
        'Nom Complet': m.full_name,
        'Indice H': m.h_index,
        'Publications': m.publication_count,
        'Domaine de Recherche': m.research_field || 'N/A'
      }));
      
      // Create workbook
      const workbook = XLSX.utils.book_new();
      
      // Add sheets
      const summaryWS = XLSX.utils.json_to_sheet(summarySheet);
      const membersWS = XLSX.utils.json_to_sheet(membersSheet);
      const publicationsWS = XLSX.utils.json_to_sheet(publicationsSheet);
      const topMembersWS = XLSX.utils.json_to_sheet(topMembersSheet);
      
      // Set column widths
      summaryWS['!cols'] = [{ wch: 30 }, { wch: 30 }];
      membersWS['!cols'] = [
        { wch: 20 }, { wch: 15 }, { wch: 25 }, 
        { wch: 12 }, { wch: 15 }, { wch: 25 }
      ];
      publicationsWS['!cols'] = [{ wch: 10 }, { wch: 20 }];
      topMembersWS['!cols'] = [
        { wch: 12 }, { wch: 20 }, { wch: 12 }, 
        { wch: 15 }, { wch: 25 }
      ];
      
      XLSX.utils.book_append_sheet(workbook, summaryWS, 'Résumé');
      XLSX.utils.book_append_sheet(workbook, membersWS, 'Tous les Membres');
      XLSX.utils.book_append_sheet(workbook, publicationsWS, 'Publications');
      XLSX.utils.book_append_sheet(workbook, topMembersWS, 'Top 5');
      
      // Write file
      const filename = `${data.teamName}_Rapport_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(workbook, filename);
      
      return true;
    } catch (error) {
      console.error('Excel generation error:', error);
      throw error;
    }
  };

  const generatePPTX = async (data: ReportData) => {
    try {
      const PptxGenJS = (await import('pptxgenjs')).default;
      const pptx = new PptxGenJS();
      
      const primaryColor = '2563EB';
      const accentColor = '1E40AF';
      
      // Slide 1: Title
      let slide = pptx.addSlide();
      slide.background = { color: 'F3F4F6' };
      slide.addText(`${data.teamName}`, { 
        x: 0.5, 
        y: 1.5, 
        w: 9, 
        h: 1, 
        fontSize: 36, 
        bold: true, 
        color: primaryColor 
      });
      slide.addText('Rapport d\'Équipe', { 
        x: 0.5, 
        y: 2.7, 
        w: 9, 
        h: 0.6, 
        fontSize: 24, 
        color: accentColor 
      });
      slide.addText(`Généré le: ${data.generatedAt}`, { 
        x: 0.5, 
        y: 4, 
        w: 9, 
        h: 0.5, 
        fontSize: 12, 
        color: '666666' 
      });
      slide.addText(`Période: ${data.period}`, { 
        x: 0.5, 
        y: 4.6, 
        w: 9, 
        h: 0.5, 
        fontSize: 12, 
        color: '666666' 
      });
      
      // Slide 2: Summary
      slide = pptx.addSlide();
      slide.addText('Résumé Exécutif', { 
        x: 0.5, 
        y: 0.5, 
        w: 9, 
        h: 0.6, 
        fontSize: 28, 
        bold: true, 
        color: primaryColor 
      });
      
      const summaryMetrics = [
        `Nombre de Membres: ${data.stats.member_count}`,
        `Publications Totales: ${data.stats.total_pubs}`,
        `Citations Totales: ${data.stats.total_citations}`,
        `Indice H Moyen: ${data.stats.avg_h_index.toFixed(2)}`,
        `Chef d\'Équipe: ${data.stats.leader || 'Non assigné'}`
      ];
      
      slide.addText(summaryMetrics.join('\n'), { 
        x: 0.5, 
        y: 1.5, 
        w: 9, 
        h: 3, 
        fontSize: 16, 
        color: '333333',
        valign: 'top'
      });
      
      // Slide 3: Top Members
      slide = pptx.addSlide();
      slide.addText('Top 5 Membres par Indice H', { 
        x: 0.5, 
        y: 0.5, 
        w: 9, 
        h: 0.6, 
        fontSize: 28, 
        bold: true, 
        color: primaryColor 
      });
      
      const topMembersRows = [
        [{ text: '#', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } },
         { text: 'Nom', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } },
         { text: 'Indice H', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } },
         { text: 'Publications', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } }],
        ...data.topMembers.map((m, i) => [
          { text: (i + 1).toString() },
          { text: m.full_name },
          { text: m.h_index.toString() },
          { text: m.publication_count.toString() }
        ])
      ];
      
      slide.addTable(topMembersRows, { 
        x: 0.5, 
        y: 1.5, 
        w: 9, 
        h: 3.5,
        border: { pt: 1, color: 'CCCCCC' }
      });
      
      // Slide 4: All Members
      slide = pptx.addSlide();
      slide.addText('Tous les Membres', { 
        x: 0.5, 
        y: 0.5, 
        w: 9, 
        h: 0.6, 
        fontSize: 28, 
        bold: true, 
        color: primaryColor 
      });
      
      const allMembersRows = [
        [{ text: 'Nom', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } },
         { text: 'Indice H', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } },
         { text: 'Publications', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } },
         { text: 'Domaine', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } }],
        ...data.members.map(m => [
          { text: m.full_name },
          { text: m.h_index.toString() },
          { text: m.publication_count.toString() },
          { text: m.research_field || 'N/A' }
        ])
      ];
      
      slide.addTable(allMembersRows, { 
        x: 0.5, 
        y: 1.5, 
        w: 9, 
        h: 3.5,
        border: { pt: 1, color: 'CCCCCC' }
      });
      
      // Slide 5: Publications by Year
      if (data.publicationsByYear.length > 0) {
        slide = pptx.addSlide();
        slide.addText('Publications par Année', { 
          x: 0.5, 
          y: 0.5, 
          w: 9, 
          h: 0.6, 
          fontSize: 28, 
          bold: true, 
          color: primaryColor 
        });
        
        const pubRows = [
          [{ text: 'Année', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } },
           { text: 'Nombre', options: { bold: true, color: 'FFFFFF', fill: { color: primaryColor } } }],
          ...data.publicationsByYear.map(p => [
            { text: p.year.toString() },
            { text: p.count.toString() }
          ])
        ];
        
        slide.addTable(pubRows, { 
          x: 0.5, 
          y: 1.5, 
          w: 9, 
          h: 3.5,
          border: { pt: 1, color: 'CCCCCC' }
        });
      }
      
      // Save PPTX
      const filename = `${data.teamName}_Rapport_${new Date().toISOString().split('T')[0]}.pptx`;
      await pptx.writeFile({ fileName: filename });
      
      return true;
    } catch (error) {
      console.error('PPTX generation error:', error);
      throw error;
    }
  };

  // Fonction pour télécharger un format spécifique
  const handleDownloadSingle = async (format: 'pdf' | 'excel' | 'pptx') => {
    setGenerating(true);
    setErrorMessage(null);
    
    try {
      const reportData = generateReportData();
      
      if (format === 'pdf') {
        await generatePDF(reportData);
        setSuccessMessage('Rapport PDF téléchargé avec succès !');
      } else if (format === 'excel') {
        generateExcel(reportData);
        setSuccessMessage('Rapport Excel téléchargé avec succès !');
      } else if (format === 'pptx') {
        await generatePPTX(reportData);
        setSuccessMessage('Présentation PowerPoint téléchargée avec succès !');
      }
    } catch (error) {
      console.error(`Error generating ${format.toUpperCase()} report:`, error);
      setErrorMessage(`Erreur lors de la génération du rapport ${format.toUpperCase()}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadAll = async () => {
    setGenerating(true);
    setErrorMessage(null);
    
    try {
      const reportData = generateReportData();
      
      await generatePDF(reportData);
      await new Promise(resolve => setTimeout(resolve, 300));
      
      generateExcel(reportData);
      await new Promise(resolve => setTimeout(resolve, 300));
      
      await generatePPTX(reportData);
      
      setSuccessMessage('Tous les rapports téléchargés avec succès !');
    } catch (error) {
      console.error('Error downloading all reports:', error);
      setErrorMessage('Erreur lors du téléchargement de tous les rapports');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <TeamLayout title="Team Report" subtitle="Chargement des données...">
        <div className="flex items-center justify-center h-96">
          <Loader className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      </TeamLayout>
    );
  }

  const reportStats = {
    totalPublications: stats?.total_pubs || 0,
    teamMembers: stats?.member_count || 0,
    currentDate: currentDate.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }),
    avgCitations: stats?.total_citations ? Math.round(stats.total_citations / stats.member_count) : 0
  };

  return (
    <TeamLayout
      title="Team Report" 
      subtitle="Générez des rapports complets sur la productivité de votre équipe"
    >
      {/* Toast Messages */}
      {successMessage && (
        <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className="bg-green-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            {successMessage}
          </div>
        </div>
      )}
      
      {errorMessage && (
        <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className="bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {errorMessage}
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Users}
          label="Membres de l'Équipe"
          value={reportStats.teamMembers}
          iconColor="bg-primary-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Publications Totales"
          value={reportStats.totalPublications}
          iconColor="bg-purple-600"
        />
        <StatCard
          icon={Calendar}
          label="Date Actuelle"
          value={reportStats.currentDate}
          iconColor="bg-success-600"
        />
        <StatCard
          icon={FileText}
          label="Citations Moyennes"
          value={reportStats.avgCitations}
          iconColor="bg-orange-600"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Report Settings */}
        <div className="col-span-2 bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Générer un Nouveau Rapport</h3>

          <div className="space-y-6">
            {/* Report Period */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Période du Rapport
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: 'last-12-months', label: 'Les 12 Derniers Mois' },
                  { value: 'last-3-years', label: 'Les 3 Dernières Années' },
                  { value: 'all-time', label: 'Tous les Temps' }
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSelectedPeriod(option.value)}
                    className={`px-4 py-3 rounded-lg border-2 transition-all text-sm font-medium ${
                      selectedPeriod === option.value
                        ? 'border-primary-600 bg-primary-50 text-primary-600'
                        : 'border-gray-300 hover:border-gray-400 text-gray-700'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Report Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Type de Rapport
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'summary', label: 'Résumé de l\'Équipe', desc: 'Vue d\'ensemble des métriques' },
                  { value: 'detailed', label: 'Analyse Détaillée', desc: 'Toutes les métriques et comparaisons' }
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSelectedType(option.value)}
                    className={`px-4 py-4 rounded-lg border-2 transition-all text-left ${
                      selectedType === option.value
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className={`text-sm font-medium ${
                      selectedType === option.value ? 'text-primary-600' : 'text-gray-900'
                    }`}>
                      {option.label}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{option.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Boutons de téléchargement */}
            <div className="border-t pt-6 mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Télécharger le Rapport
              </label>
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => handleDownloadSingle('pdf')}
                  disabled={generating}
                  className="px-4 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FileText className="w-4 h-4" />
                  PDF
                </button>
                <button
                  onClick={() => handleDownloadSingle('excel')}
                  disabled={generating}
                  className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Excel
                </button>
                <button
                  onClick={() => handleDownloadSingle('pptx')}
                  disabled={generating}
                  className="px-4 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FileImage className="w-4 h-4" />
                  PowerPoint
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Téléchargement direct avec les paramètres actuels
              </p>
            </div>

            {/* Bouton Tout Télécharger */}
            <div className="pt-2">
              <button
                onClick={handleDownloadAll}
                disabled={generating}
                className="w-full px-6 py-3 bg-success-600 text-white rounded-lg font-semibold hover:bg-success-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Téléchargement...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    Tout Télécharger (PDF + Excel + PowerPoint)
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Report Preview */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Aperçu du Rapport</h3>
          <div className="bg-gray-50 rounded-lg p-4 mb-4" style={{ height: '400px' }}>
            <div className="space-y-3">
              <div className="bg-white rounded p-3">
                <p className="text-xs text-gray-500 font-semibold">ÉQUIPE</p>
                <p className="text-sm font-semibold text-gray-900">{stats?.team_name || 'N/A'}</p>
              </div>
              <div className="bg-white rounded p-3">
                <p className="text-xs text-gray-500 font-semibold">MEMBRES</p>
                <p className="text-sm font-semibold text-gray-900">{stats?.member_count || 0}</p>
              </div>
              <div className="bg-white rounded p-3">
                <p className="text-xs text-gray-500 font-semibold">PUBLICATIONS</p>
                <p className="text-sm font-semibold text-gray-900">{stats?.total_pubs || 0}</p>
              </div>
              <div className="bg-white rounded p-3">
                <p className="text-xs text-gray-500 font-semibold">CITATIONS</p>
                <p className="text-sm font-semibold text-gray-900">{stats?.total_citations || 0}</p>
              </div>
              <div className="bg-white rounded p-3">
                <p className="text-xs text-gray-500 font-semibold">INDICE H MOYEN</p>
                <p className="text-sm font-semibold text-gray-900">{stats?.avg_h_index.toFixed(2) || '0'}</p>
              </div>
              <div className="bg-white rounded p-3">
                <p className="text-xs text-gray-500 font-semibold">PÉRIODE</p>
                <p className="text-sm font-semibold text-gray-900">{selectedPeriod.replace(/-/g, ' ')}</p>
              </div>
            </div>
          </div>
          <div className="border-t pt-4">
            <p className="text-xs font-semibold text-gray-500 mb-2">TYPE DE RAPPORT</p>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-primary-100 text-primary-700 text-xs font-medium rounded-full">
                {selectedType === 'summary' ? 'Résumé' : 'Analyse Détaillée'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </TeamLayout>
  );
};