import React, { useState, useMemo } from 'react';
import { ProcessedLead } from '../types';
import { Search, MapPin, Globe, Trash2, CheckCircle, XCircle, Mail, Phone } from 'lucide-react';

interface LeadTableProps {
  leads: ProcessedLead[];
  onDelete: (id: string) => void;
}

export const LeadTable: React.FC<LeadTableProps> = ({ leads, onDelete }) => {
  const [filterNiche, setFilterNiche] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Get unique niches for filter tabs based on actual data
  const uniqueNiches = useMemo(() => {
    const niches = new Set(leads.map(l => l.niche));
    return ['All', ...Array.from(niches).sort()];
  }, [leads]);

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.province.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesNiche = filterNiche === 'All' || lead.niche === filterNiche;
    
    return matchesSearch && matchesNiche;
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50/50 rounded-t-xl">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search businesses..." 
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto max-w-md scrollbar-thin">
            {uniqueNiches.map(niche => (
              <button
                key={niche}
                onClick={() => setFilterNiche(niche)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterNiche === niche 
                    ? 'bg-indigo-100 text-indigo-700' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {niche}
              </button>
            ))}
          </div>
        </div>
        
        <div className="text-xs text-slate-500">
          Showing {filteredLeads.length} of {leads.length} leads
        </div>
      </div>

      {/* Table */}
      <div className="overflow-auto flex-1">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 sticky top-0 z-10 text-slate-500 font-medium border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Business Name</th>
              <th className="px-4 py-3">Niche</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Web Status</th>
              <th className="px-4 py-3">Web</th>
              <th className="px-4 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLeads.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                  No leads found matching your filters.
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {lead.businessName}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600">
                      {lead.niche}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {lead.city}, {lead.province}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div className="flex items-center gap-1 text-xs font-mono">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {lead.phoneNumber || <span className="text-slate-300">-</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                     {lead.email ? (
                        <div className="flex items-center gap-1 text-xs" title={lead.email}>
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span className="truncate max-w-[150px]">{lead.email}</span>
                        </div>
                     ) : (
                        <span className="text-slate-300 text-xs">-</span>
                     )}
                  </td>
                  <td className="px-4 py-3">
                    {lead.websiteStatus === 'Has Website' ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                        <CheckCircle className="w-3 h-3" />
                        Has Website
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                        <XCircle className="w-3 h-3" />
                        No Website
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {lead.website && (
                      <a href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} 
                         target="_blank" 
                         rel="noopener noreferrer"
                         className="text-indigo-600 hover:text-indigo-800 hover:underline inline-flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        <span className="truncate max-w-[80px]">Link</span>
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button 
                      onClick={() => onDelete(lead.id)}
                      className="p-1.5 hover:bg-red-50 text-slate-300 hover:text-red-600 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};