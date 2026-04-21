import React from 'react';
import { InstitutionSidebar } from '../institute/institutesidebar';

interface InstitutionLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export const InstitutionLayout: React.FC<InstitutionLayoutProps> = ({ 
  children, 
  title, 
  subtitle 
}) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <InstitutionSidebar />
      <div className="ml-64">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            {subtitle && <p className="text-gray-600 mt-1">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
};