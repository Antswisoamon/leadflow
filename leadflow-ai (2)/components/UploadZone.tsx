import React, { useCallback } from 'react';
import { Upload, FileSpreadsheet, Loader2 } from 'lucide-react';

interface UploadZoneProps {
  onFileUpload: (file: File) => void;
  isProcessing: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onFileUpload, isProcessing }) => {
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isProcessing) return;
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onFileUpload(files[0]);
    }
  }, [onFileUpload, isProcessing]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileUpload(e.target.files[0]);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={`
        relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-200
        ${isProcessing 
          ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-70' 
          : 'border-indigo-300 bg-white hover:border-indigo-500 hover:bg-indigo-50 cursor-pointer shadow-sm hover:shadow-md'}
      `}
    >
      <input
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleChange}
        disabled={isProcessing}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
      
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className={`p-4 rounded-full ${isProcessing ? 'bg-slate-100' : 'bg-indigo-100'}`}>
          {isProcessing ? (
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          ) : (
            <Upload className="w-8 h-8 text-indigo-600" />
          )}
        </div>
        
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-slate-900">
            {isProcessing ? 'Analyzing Data...' : 'Upload Leads File'}
          </h3>
          <p className="text-sm text-slate-500 max-w-xs mx-auto">
            {isProcessing 
              ? 'Gemini is extracting and categorizing your leads. This may take a moment.'
              : 'Drag & drop CSV or Excel file here, or click to browse.'}
          </p>
        </div>

        {!isProcessing && (
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-white px-3 py-1 rounded-full border border-slate-100 shadow-sm">
            <FileSpreadsheet className="w-3 h-3" />
            <span>Supports .xlsx, .csv</span>
          </div>
        )}
      </div>
    </div>
  );
};