import React, { useState, useMemo } from 'react';
import { UploadZone } from './components/UploadZone';
import { LeadTable } from './components/LeadTable';
import { ApifyImport, WebsiteFilter } from './components/ApifyImport';
import { ChatWidget } from './components/ChatWidget';
import { parseFile, exportToExcel } from './services/excelService';
import { processLeadsBatch, findLiveLeads } from './services/geminiService';
import { fetchApifyLeads } from './services/apifyService';
import { ProcessedLead, ProcessingStats } from './types';
import { Download, Layers, ShieldCheck, FileSpreadsheet, Database, Trash2, RefreshCw } from 'lucide-react';

function App() {
  const [leads, setLeads] = useState<ProcessedLead[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [importMode, setImportMode] = useState<'file' | 'apify'>('apify');
  
  // Derived statistics
  const stats: ProcessingStats = useMemo(() => {
    return {
      total: leads.length,
      processed: leads.length,
      duplicates: 0,
      failed: 0
    };
  }, [leads]);

  // Get unique provinces for tabs
  const provinces = useMemo(() => {
    const provs = new Set(leads.map(l => l.province));
    return Array.from(provs).sort();
  }, [leads]);

  /**
   * Core function to merge new leads with existing ones, handling deduplication.
   */
  const mergeLeads = (newLeads: ProcessedLead[]) => {
    setLeads(prev => {
      const existingKeys = new Set(prev.map(l => {
        const cleanName = l.businessName.toLowerCase().trim();
        const cleanPhone = l.phoneNumber.replace(/\D/g, ''); 
        return `${cleanName}|${cleanPhone}`;
      }));
      
      let duplicatesCount = 0;
      const uniqueNew: ProcessedLead[] = [];
      
      newLeads.forEach(l => {
        const cleanName = l.businessName.toLowerCase().trim();
        const cleanPhone = l.phoneNumber.replace(/\D/g, '');
        
        // If phone is empty, fallback to just name+city for uniqueness
        const key = cleanPhone.length > 5 
          ? `${cleanName}|${cleanPhone}` 
          : `${cleanName}|${l.city.toLowerCase().trim()}`;

        if (existingKeys.has(key)) {
          duplicatesCount++;
        } else {
          existingKeys.add(key);
          uniqueNew.push(l);
        }
      });

      if (uniqueNew.length === 0 && newLeads.length > 0) {
        setTimeout(() => {
            alert(`Found ${newLeads.length} leads, but ALL were duplicates of existing leads in the table.`);
        }, 100);
      } else if (duplicatesCount > 0) {
         setTimeout(() => {
            alert(`Import Complete:\n\n• ${uniqueNew.length} new leads added.\n• ${duplicatesCount} duplicates skipped.`);
         }, 100);
      }
      
      return [...prev, ...uniqueNew];
    });
  };

  const processRawData = async (rawData: any[], targetNiche: string = "General") => {
    try {
      const totalRows = rawData.length;
      setProgress({ current: 0, total: totalRows });

      const BATCH_SIZE = 10; 
      let processedCount = 0;
      const processedLeads: ProcessedLead[] = [];

      for (let i = 0; i < totalRows; i += BATCH_SIZE) {
        const batch = rawData.slice(i, i + BATCH_SIZE);
        const batchResults = await processLeadsBatch(batch, i, targetNiche);
        if (batchResults) processedLeads.push(...batchResults);
        
        processedCount += batch.length;
        setProgress({ current: Math.min(processedCount, totalRows), total: totalRows });
      }

      mergeLeads(processedLeads);

    } catch (error) {
      console.error("Processing error", error);
      alert("Error processing data batch.");
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      setIsProcessing(true);
      const rawData = await parseFile(file);
      await processRawData(rawData, "General");
    } catch (error) {
      console.error("File parsing failed", error);
      alert("Failed to parse file.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImport = async (niche: string, city: string, source: 'live' | 'apify', websiteFilter: WebsiteFilter) => {
    setIsProcessing(true);
    setProgress({ current: 1, total: 100 }); // Fake start progress

    try {
      if (source === 'live') {
        // 1. LIVE SEARCH (Gemini)
        // This brings FRESH data
        const liveResults = await findLiveLeads(niche, city, websiteFilter);
        if (liveResults.length === 0) {
          alert(`Gemini couldn't find live results for ${niche} in ${city}. Try a broader city name or different criteria.`);
        } else {
          mergeLeads(liveResults);
        }
      } else {
        // 2. APIFY ARCHIVE (Static)
        const rawData = await fetchApifyLeads(niche, city, websiteFilter);
        if (rawData.length === 0) {
          alert(`No matching leads found in Apify Dataset for "${city}" with website criteria: ${websiteFilter}.`);
        } else {
          await processRawData(rawData, niche);
        }
      }
    } catch (error) {
      console.error("Import failed", error);
      alert("Import failed. See console for details.");
    } finally {
      setIsProcessing(false);
      setProgress({ current: 0, total: 0 });
    }
  };

  const handleDelete = (id: string) => {
    setLeads(prev => prev.filter(l => l.id !== id));
  };

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all leads from the table?")) {
      setLeads([]);
    }
  };

  const handleExport = () => {
    if (leads.length === 0) return;
    exportToExcel(leads);
  };

  const getLeadsByTab = () => {
    if (activeTab === 'ALL') return leads;
    return leads.filter(l => l.province === activeTab);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
              <Layers className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none">LeadFlow AI</h1>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">South Africa Edition</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-1.5 text-sm text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                <ShieldCheck className="w-4 h-4" />
                <span className="font-medium">Gemini 2.5 Active</span>
             </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Top Section: Import Controls & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Import Method Tabs & Zone */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="bg-slate-200 p-1 rounded-lg inline-flex self-start">
               <button
                 onClick={() => setImportMode('apify')}
                 className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 transition-all ${
                   importMode === 'apify' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                 }`}
               >
                 <Database className="w-4 h-4" />
                 Lead Finder
               </button>
               <button
                 onClick={() => setImportMode('file')}
                 className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 transition-all ${
                   importMode === 'file' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                 }`}
               >
                 <FileSpreadsheet className="w-4 h-4" />
                 Upload File
               </button>
            </div>

            <div className="h-full">
              {importMode === 'apify' ? (
                <ApifyImport onImport={handleImport} isProcessing={isProcessing} />
              ) : (
                <UploadZone onFileUpload={handleFileUpload} isProcessing={isProcessing} />
              )}
            </div>
            
            {/* Progress Bar (Shared) */}
            {isProcessing && (
               <div className="space-y-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                 <div className="flex justify-between text-sm text-slate-600">
                    <span className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse" />
                      Searching & Processing...
                    </span>
                    <span className="font-mono font-medium">{progress.total > 0 ? Math.round((progress.current / Math.max(progress.total, 1)) * 100) + '%' : '...'}</span>
                 </div>
                 <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                   <div 
                      className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${(progress.current / Math.max(progress.total, 1)) * 100}%` }}
                   />
                 </div>
               </div>
             )}
          </div>

          {/* Stats Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col justify-center space-y-6 h-full">
             <h3 className="text-lg font-semibold text-slate-900">Session Stats</h3>
             <div className="grid grid-cols-2 gap-4">
               <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                 <p className="text-slate-500 text-xs uppercase font-semibold tracking-wider">Total Leads</p>
                 <p className="text-3xl font-bold text-slate-900 mt-1">{stats.total}</p>
               </div>
               <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                 <p className="text-slate-500 text-xs uppercase font-semibold tracking-wider">Provinces</p>
                 <p className="text-3xl font-bold text-indigo-600 mt-1">{provinces.length}</p>
               </div>
             </div>
             
             <div className="space-y-3">
               <button
                 onClick={handleExport}
                 disabled={leads.length === 0 || isProcessing}
                 className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-slate-900/20"
               >
                 <Download className="w-4 h-4" />
                 Export Master Excel
               </button>

               {leads.length > 0 && (
                 <button
                   onClick={handleClearAll}
                   disabled={isProcessing}
                   className="w-full flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-600 hover:text-red-600 py-2 rounded-lg text-sm font-medium transition-all"
                 >
                   <Trash2 className="w-4 h-4" />
                   Clear All Leads
                 </button>
               )}
             </div>
          </div>
        </div>

        {/* Bottom Section: Data View */}
        <div className="flex flex-col h-[600px]">
          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-slate-200 mb-4 scrollbar-thin">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'ALL' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' 
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Regions
            </button>
            {provinces.map(prov => (
              <button
                key={prov}
                onClick={() => setActiveTab(prov)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === prov 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' 
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {prov}
              </button>
            ))}
          </div>

          {/* Table Content */}
          <div className="flex-1 min-h-0">
             <LeadTable leads={getLeadsByTab()} onDelete={handleDelete} />
          </div>
        </div>
      </main>

      {/* Chat Widget */}
      <ChatWidget />
    </div>
  );
}

export default App;
