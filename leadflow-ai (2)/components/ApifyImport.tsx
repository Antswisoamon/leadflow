import React, { useState } from 'react';
import { CloudDownload, Loader2, MapPin, Briefcase, Globe, Database, Search, Monitor } from 'lucide-react';

export type WebsiteFilter = 'any' | 'has_website' | 'no_website';

interface ApifyImportProps {
  onImport: (niche: string, city: string, source: 'live' | 'apify', websiteFilter: WebsiteFilter) => void;
  isProcessing: boolean;
}

export const ApifyImport: React.FC<ApifyImportProps> = ({ onImport, isProcessing }) => {
  const [city, setCity] = useState('');
  const [niche, setNiche] = useState('Plumber');
  const [source, setSource] = useState<'live' | 'apify'>('live');
  const [websiteFilter, setWebsiteFilter] = useState<WebsiteFilter>('any');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (city.trim() && niche.trim()) {
      onImport(niche, city, source, websiteFilter);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm h-full flex flex-col justify-center">
      <div className="flex flex-col items-center text-center space-y-6 max-w-md mx-auto w-full">
        
        <div className={`p-4 rounded-full ${source === 'live' ? 'bg-indigo-50' : 'bg-slate-100'}`}>
          {source === 'live' ? (
            <Globe className="w-10 h-10 text-indigo-600" />
          ) : (
            <Database className="w-10 h-10 text-slate-500" />
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-slate-900">Lead Finder</h3>
          <p className="text-sm text-slate-500">
            {source === 'live' 
              ? "Use Google Search to find fresh, real-time business leads in South Africa."
              : "Import cached leads from the Apify Dataset archive."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
          
          {/* Source Toggle */}
          <div className="flex bg-slate-100 p-1 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => setSource('live')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-medium rounded-md transition-all ${
                source === 'live' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Globe className="w-3 h-3" /> Live Search
            </button>
            <button
              type="button"
              onClick={() => setSource('apify')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-medium rounded-md transition-all ${
                source === 'apify' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Database className="w-3 h-3" /> Dataset Archive
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1 uppercase tracking-wide">Target City / Province</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Cape Town, Durban"
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1 uppercase tracking-wide">Business Niche</label>
            <div className="relative">
              <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                required
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="e.g. Plumber, Roofer"
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1 uppercase tracking-wide">Website Criteria</label>
            <div className="relative">
              <Monitor className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                value={websiteFilter}
                onChange={(e) => setWebsiteFilter(e.target.value as WebsiteFilter)}
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none"
              >
                <option value="any">Show All (With or Without)</option>
                <option value="has_website">Must Have Website</option>
                <option value="no_website">No Website Only</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isProcessing || !city.trim() || !niche.trim()}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4 ${
              source === 'live' 
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white' 
                : 'bg-slate-800 hover:bg-slate-900 text-white'
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{source === 'live' ? 'Searching Live...' : 'Fetching Dataset...'}</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>{source === 'live' ? 'Find Leads Now' : 'Import from Archive'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
