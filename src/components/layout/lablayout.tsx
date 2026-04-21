// components/layout/LabLayout.tsx
import React from 'react';
import { LabSidebar } from '../layout/labsidebar';

interface LabLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  labId?: string;
}
 
export const LabLayout: React.FC<LabLayoutProps> = ({ 
  children, 
  title, 
  subtitle,
  labId 
}) => {
  return (
    <div className="flex">
      <LabSidebar labId={labId} />
      <div className="flex-1 flex flex-col ml-64">
        {/* Header unique - supprime la duplication */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
          <div className="px-8 py-6">
            <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
            {subtitle && (
              <p className="text-sm text-gray-600 mt-2">{subtitle}</p>
            )}
          </div>
        </header>
        
        {/* Main content */}
        <main className="flex-1 px-8 py-6 bg-gray-50">
          <div className="space-y-6 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};