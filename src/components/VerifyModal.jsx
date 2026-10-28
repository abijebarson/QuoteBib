import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cleanTitle } from '../utils/bibtexUtils';
import {
  verifyReferencesBatch,
  verifySingleReference,
  applyInspireUpdatesToReference
} from '../utils/inspireVerifier';

// Icons
const IconShieldCheck = ({ className = "w-5 h-5" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <path d="m9 12 2 2 4-4"/>
  </svg>
);

const IconAlertTriangle = ({ className = "w-5 h-5" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
    <line x1="12" y1="9" x2="12" y2="13"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const IconCheck = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const IconX = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

const IconExternalLink = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
    <polyline points="15 3 21 3 21 9"/>
    <line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
);

const IconRefresh = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
    <path d="M21 3v5h-5"/>
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
    <path d="M8 16H3v5"/>
  </svg>
);

const IconDatabase = ({ className = "w-5 h-5" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="12" cy="5" rx="9" ry="3"/>
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
  </svg>
);

const IconSparkles = ({ className = "w-4 h-4" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
    <path d="M5 3v4"/>
    <path d="M19 17v4"/>
    <path d="M3 5h4"/>
    <path d="M17 19h4"/>
  </svg>
);

export default function VerifyModal({
  isOpen,
  onClose,
  references = [],
  onUpdateReferences,
  onShowToast,
  targetReferenceId = null // If set, verify only this reference
}) {
  const [step, setStep] = useState('select'); // 'select' | 'verifying' | 'report'
  const [selectedPlatform, setSelectedPlatform] = useState('inspire');
  const [scope, setScope] = useState('all'); // 'all' | 'unverified'
  const [progress, setProgress] = useState({ current: 0, total: 0, currentTitle: '' });
  const [report, setReport] = useState(null);
  const [filterTab, setFilterTab] = useState('issues'); // 'issues' | 'all' | 'verified' | 'not_found'
  const [selectedFieldUpdates, setSelectedFieldUpdates] = useState({}); // { [refId]: { [field]: boolean } }
  const abortControllerRef = useRef(null);

  // Filter references based on scope
  const targetRefs = targetReferenceId
    ? references.filter(r => r.id === targetReferenceId)
    : (scope === 'unverified' ? references.filter(r => !r.verified) : references);

  useEffect(() => {
    if (isOpen) {
      if (targetReferenceId) {
        setScope('all');
        // Auto-start for single reference
        startVerification([references.find(r => r.id === targetReferenceId)].filter(Boolean));
      } else {
        setStep('select');
        setReport(null);
      }
    } else {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    }
  }, [isOpen, targetReferenceId]);

  const startVerification = async (refsToVerify = targetRefs) => {
    if (refsToVerify.length === 0) {
      onShowToast('No references to verify in this selection.');
      return;
    }

    setStep('verifying');
    setProgress({ current: 0, total: refsToVerify.length, currentTitle: 'Preparing...' });

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const batchResult = await verifyReferencesBatch(refsToVerify, {
        signal: abortController.signal,
        onProgress: (p) => {
          setProgress({
            current: p.current,
            total: p.total,
            currentTitle: p.currentTitle
          });
        }
      });

      // Initialize selected updates: by default check all missing fields and discrepancies
      const initialSelected = {};
      batchResult.results.forEach(res => {
        if (res.status === 'has_issues' && res.fieldDiffs) {
          initialSelected[res.entryId] = {};
          res.fieldDiffs.forEach(d => {
            if (d.status === 'missing' || d.status === 'discrepancy') {
              initialSelected[res.entryId][d.field] = true;
            }
          });
        }
      });

      setSelectedFieldUpdates(initialSelected);
      setReport(batchResult);
      setStep('report');
      // If there are issues, default to 'issues' tab, else 'all'
      setFilterTab(batchResult.stats.issuesCount > 0 ? 'issues' : 'all');
    } catch (err) {
      if (err.name === 'AbortError' || err.message === 'Verification cancelled') {
        setStep('select');
        onShowToast('Verification cancelled.');
      } else {
        console.error('Verification error:', err);
        setStep('select');
        onShowToast(`Verification failed: ${err.message}`);
      }
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const toggleFieldSelection = (refId, fieldName) => {
    setSelectedFieldUpdates(prev => {
      const refUpdates = { ...(prev[refId] || {}) };
      refUpdates[fieldName] = !refUpdates[fieldName];
      return {
        ...prev,
        [refId]: refUpdates
      };
    });
  };

  // Apply updates for a single reference
  const handleApplySingle = (res) => {
    const refUpdates = selectedFieldUpdates[res.entryId] || {};
    const selectedFields = Object.keys(refUpdates).filter(k => refUpdates[k]);

    if (selectedFields.length === 0) {
      onShowToast('No fields selected to update.');
      return;
    }

    const updatedRef = applyInspireUpdatesToReference(
      res.entry,
      selectedFields,
      res.inspireRecord,
      true
    );

    onUpdateReferences([updatedRef]);
    onShowToast(`Updated "${res.entry.citationKey}" with ${selectedFields.length} field(s) from Inspire HEP!`);

    // Mark as updated in report
    setReport(prev => {
      if (!prev) return null;
      return {
        ...prev,
        results: prev.results.map(r => r.entryId === res.entryId ? {
          ...r,
          status: 'verified',
          summary: 'Updated and verified with Inspire HEP!',
          fieldDiffs: r.fieldDiffs.map(d => selectedFields.includes(d.field) ? { ...d, status: 'match', currentValue: d.inspireValue } : d)
        } : r)
      };
    });
  };

  // Apply all selected updates across all references in the report
  const handleApplyAllSelected = (onlyMissing = false) => {
    if (!report) return;

    let updatedCount = 0;
    const updatedRefsList = [];

    report.results.forEach(res => {
      if (res.status === 'has_issues' && res.inspireRecord) {
        const refUpdates = selectedFieldUpdates[res.entryId] || {};
        let fieldsToUpdate = Object.keys(refUpdates).filter(k => refUpdates[k]);

        if (onlyMissing) {
          // Only take fields that were missing originally
          const missingFields = new Set(res.fieldDiffs.filter(d => d.status === 'missing').map(d => d.field));
          fieldsToUpdate = fieldsToUpdate.filter(f => missingFields.has(f));
        }

        if (fieldsToUpdate.length > 0) {
          const updated = applyInspireUpdatesToReference(
            res.entry,
            fieldsToUpdate,
            res.inspireRecord,
            true
          );
          updatedRefsList.push(updated);
          updatedCount++;
        }
      }
    });

    if (updatedRefsList.length === 0) {
      onShowToast('No updates were applied.');
      return;
    }

    onUpdateReferences(updatedRefsList);
    onShowToast(`Successfully updated ${updatedCount} reference(s) with real data from Inspire HEP!`);
    onClose();
  };

  if (!isOpen) return null;

  // Filtered list of results for display
  const displayedResults = (report?.results || []).filter(res => {
    if (filterTab === 'issues') return res.status === 'has_issues';
    if (filterTab === 'verified') return res.status === 'verified';
    if (filterTab === 'not_found') return res.status === 'not_found' || res.status === 'error';
    return true;
  });

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 overflow-hidden">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={step === 'verifying' ? undefined : onClose}
      />

      {/* Modal Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", stiffness: 450, damping: 30 }}
        className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-white/10 flex flex-col overflow-hidden z-10"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-200 dark:border-white/10 flex items-center justify-between bg-slate-50/75 dark:bg-slate-950/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40">
              <IconShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                Verify & Auto-Fill References
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Cross-check bibliographic data against canonical platforms and fill missing volume, year, and metadata.
              </p>
            </div>
          </div>
          {step !== 'verifying' && (
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="Close"
            >
              <IconX className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

          {/* STEP 1: Platform Selection & Options */}
          {step === 'select' && (
            <div className="space-y-6">
              {/* Platform Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-2">
                  Select Comparison Platform
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Inspire HEP Card */}
                  <div
                    onClick={() => setSelectedPlatform('inspire')}
                    className={`relative p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      selectedPlatform === 'inspire'
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 dark:border-indigo-500 shadow-sm'
                        : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <IconDatabase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        <span className="font-bold text-sm text-gray-900 dark:text-white">Inspire HEP</span>
                      </div>
                      <span className="text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
                        Active & Supported
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-3">
                      High Energy Physics & arXiv literature repository. Curates canonical volumes, years, journals, DOIs, page numbers, and author lists.
                    </p>
                    <div className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 flex items-center gap-1 mt-auto">
                      <IconCheck className="w-3.5 h-3.5" /> Full verification & auto-fill enabled
                    </div>
                  </div>

                  {/* CrossRef (Future / Coming soon) */}
                  <div className="relative p-4 rounded-xl border border-gray-200 dark:border-white/5 bg-gray-50/50 dark:bg-slate-800/40 opacity-60 cursor-not-allowed flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <IconDatabase className="w-5 h-5 text-gray-400" />
                        <span className="font-semibold text-sm text-gray-500 dark:text-gray-400">CrossRef</span>
                      </div>
                      <span className="text-[10px] font-semibold bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">
                        Coming soon
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      Cross-disciplinary scholarly DOI registration agency for general science, medicine, and engineering publications.
                    </p>
                  </div>

                  {/* arXiv API (Coming soon) */}
                  <div className="relative p-4 rounded-xl border border-gray-200 dark:border-white/5 bg-gray-50/50 dark:bg-slate-800/40 opacity-60 cursor-not-allowed flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <IconDatabase className="w-5 h-5 text-gray-400" />
                        <span className="font-semibold text-sm text-gray-500 dark:text-gray-400">arXiv.org</span>
                      </div>
                      <span className="text-[10px] font-semibold bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">
                        Coming soon
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      Preprint open-access repository for physics, mathematics, computer science, quantitative biology, and statistics.
                    </p>
                  </div>

                  {/* Google Scholar (Coming soon) */}
                  <div className="relative p-4 rounded-xl border border-gray-200 dark:border-white/5 bg-gray-50/50 dark:bg-slate-800/40 opacity-60 cursor-not-allowed flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <IconDatabase className="w-5 h-5 text-gray-400" />
                        <span className="font-semibold text-sm text-gray-500 dark:text-gray-400">Google Scholar</span>
                      </div>
                      <span className="text-[10px] font-semibold bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">
                        Coming soon
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      Broad multi-disciplinary academic web crawler and citation index.
                    </p>
                  </div>
                </div>
              </div>

              {/* Scope Selection */}
              {!targetReferenceId && (
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-gray-200 dark:border-white/5 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    Verification Scope
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <label className="flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer">
                      <input
                        type="radio"
                        name="scope"
                        checked={scope === 'all'}
                        onChange={() => setScope('all')}
                        className="text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>All references in active workspace ({references.length} papers)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer">
                      <input
                        type="radio"
                        name="scope"
                        checked={scope === 'unverified'}
                        onChange={() => setScope('unverified')}
                        className="text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Only unverified references ({references.filter(r => !r.verified).length} papers)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* What will happen note */}
              <div className="text-xs text-gray-500 dark:text-gray-400 bg-indigo-50/50 dark:bg-indigo-950/20 p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/30 flex items-start gap-2.5">
                <IconSparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">How verification works:</span>
                  <p className="mt-0.5 leading-relaxed">
                    QuoteBib will query Inspire HEP for each reference using its DOI, arXiv identifier, title, or authors. It will inspect real journal volumes, years, and pages, produce a detailed comparison report, and let you fill any missing data with a single click.
                  </p>
                </div>
              </div>

              {/* Start Button */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => startVerification()}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-medium text-sm rounded-xl shadow-md transition-all flex items-center gap-2"
                >
                  <IconShieldCheck className="w-4 h-4" />
                  <span>Start Verification ({targetRefs.length} references)</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Running Verification Progress */}
          {step === 'verifying' && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-5">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-indigo-100 dark:border-indigo-950/60 border-t-indigo-600 dark:border-t-indigo-400 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <IconShieldCheck className="w-7 h-7" />
                </div>
              </div>

              <div className="space-y-1 max-w-md">
                <h3 className="font-bold text-base sm:text-lg text-gray-900 dark:text-white">
                  Verifying with Inspire HEP...
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Checking publication records and metadata in real-time.
                </p>
              </div>

              {/* Progress Bar */}
              <div className="w-full max-w-md space-y-2">
                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-300 font-medium">
                  <span>{progress.current} of {progress.total} references</span>
                  <span>{progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%</span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden border border-gray-200 dark:border-white/5">
                  <div
                    className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300 rounded-full"
                    style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate max-w-md italic">
                  Current: {progress.currentTitle || 'Connecting...'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancel}
                className="mt-4 px-4 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-gray-200 dark:border-white/10"
              >
                Cancel Verification
              </button>
            </div>
          )}

          {/* STEP 3: Verification Report & Auto-Fill */}
          {step === 'report' && report && (
            <div className="space-y-6">
              {/* Summary Stats Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-white/5">
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase">Total Checked</div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {report.stats.totalChecked}
                  </div>
                </div>

                <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40">
                  <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase">Issues / Missing</div>
                  <div className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                    {report.stats.issuesCount}
                  </div>
                </div>

                <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-900/40">
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase">Exact Match</div>
                  <div className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                    {report.stats.verifiedCount}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-white/5">
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase">Not Found</div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-600 dark:text-gray-400 mt-1">
                    {report.stats.notFoundCount}
                  </div>
                </div>
              </div>

              {/* Action Bar for Batch Updates */}
              {report.stats.issuesCount > 0 && (
                <div className="bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/40 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <IconSparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white">
                        Inspire HEP Auto-Fill Available
                      </h4>
                      <p className="text-[11px] text-gray-600 dark:text-gray-300">
                        {report.stats.issuesCount} reference(s) have missing volume, year, DOI, or discrepancies ready to update.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApplyAllSelected(true)}
                      className="flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg border border-gray-200 dark:border-white/10 transition-colors shadow-sm"
                      title="Only populate fields that are currently blank"
                    >
                      Fill Missing Only
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyAllSelected(false)}
                      className="flex-1 sm:flex-none px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5"
                    >
                      <IconCheck className="w-3.5 h-3.5" />
                      <span>Fill All & Fix Discrepancies</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 border-b border-gray-200 dark:border-white/10 pb-2">
                <button
                  onClick={() => setFilterTab('issues')}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                    filterTab === 'issues'
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  <IconAlertTriangle className="w-3.5 h-3.5" />
                  <span>Issues & Missing ({report.stats.issuesCount})</span>
                </button>

                <button
                  onClick={() => setFilterTab('all')}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                    filterTab === 'all'
                      ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
                      : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  All Checked ({report.stats.totalChecked})
                </button>

                <button
                  onClick={() => setFilterTab('verified')}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                    filterTab === 'verified'
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  <IconCheck className="w-3.5 h-3.5" />
                  <span>Exact Match ({report.stats.verifiedCount})</span>
                </button>

                {report.stats.notFoundCount > 0 && (
                  <button
                    onClick={() => setFilterTab('not_found')}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                      filterTab === 'not_found'
                        ? 'bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200'
                        : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    Not Found ({report.stats.notFoundCount})
                  </button>
                )}
              </div>

              {/* List of Verified / Diff Entries */}
              <div className="space-y-3">
                {displayedResults.length === 0 ? (
                  <div className="py-8 text-center text-gray-400 text-xs">
                    No references match the selected filter.
                  </div>
                ) : (
                  displayedResults.map((res) => {
                    const hasIssues = res.status === 'has_issues';
                    const isVerified = res.status === 'verified';
                    const isNotFound = res.status === 'not_found' || res.status === 'error';
                    const refUpdates = selectedFieldUpdates[res.entryId] || {};
                    const selectedCount = Object.values(refUpdates).filter(Boolean).length;

                    return (
                      <div
                        key={res.entryId}
                        className={`rounded-xl border p-4 transition-all ${
                          hasIssues
                            ? 'bg-amber-50/20 dark:bg-amber-950/10 border-amber-200/80 dark:border-amber-900/30'
                            : isVerified
                            ? 'bg-emerald-50/20 dark:bg-emerald-950/10 border-emerald-200/80 dark:border-emerald-900/30'
                            : 'bg-gray-50/50 dark:bg-slate-800/40 border-gray-200 dark:border-white/5'
                        }`}
                      >
                        {/* Reference Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-gray-900 dark:text-white bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded">
                                {res.entry.citationKey}
                              </span>
                              <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate max-w-sm sm:max-w-md">
                                {cleanTitle(res.entry.fields?.title) || res.entry.citationKey}
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                              {res.entry.fields?.author || 'Unknown Author'} &bull; {res.entry.fields?.journal || 'No Journal'} {res.entry.fields?.year && `(${res.entry.fields.year})`}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {hasIssues && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/40">
                                <IconAlertTriangle className="w-3 h-3" />
                                {res.missingCount} Missing, {res.discrepancyCount} Mismatch
                              </span>
                            )}
                            {isVerified && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
                                <IconCheck className="w-3 h-3" />
                                Verified Match
                              </span>
                            )}
                            {isNotFound && (
                              <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                                Not Found on Inspire
                              </span>
                            )}

                            {res.inspireRecord?.inspireUrl && (
                              <a
                                href={res.inspireRecord.inspireUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1 text-gray-400 hover:text-blue-600 rounded transition-colors"
                                title="Open on Inspire HEP"
                              >
                                <IconExternalLink className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Diff / Field Table for Issues */}
                        {hasIssues && res.fieldDiffs && (
                          <div className="space-y-2 mt-3 pt-3 border-t border-black/5 dark:border-white/5">
                            <div className="text-[11px] font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1">
                              Comparison Breakdown:
                            </div>

                            <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-white/5 bg-white dark:bg-slate-900/80">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-gray-50 dark:bg-slate-800/80 text-[10px] uppercase font-semibold text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-white/5">
                                  <tr>
                                    <th className="py-1.5 px-3 w-8 text-center">Apply</th>
                                    <th className="py-1.5 px-3">Field</th>
                                    <th className="py-1.5 px-3">Your Data</th>
                                    <th className="py-1.5 px-3">Inspire HEP Real Data</th>
                                    <th className="py-1.5 px-3">Status</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                                  {res.fieldDiffs
                                    .filter(d => d.status === 'missing' || d.status === 'discrepancy')
                                    .map(d => {
                                      const isChecked = !!refUpdates[d.field];
                                      return (
                                        <tr key={d.field} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                          <td className="py-2 px-3 text-center">
                                            <input
                                              type="checkbox"
                                              checked={isChecked}
                                              onChange={() => toggleFieldSelection(res.entryId, d.field)}
                                              className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                            />
                                          </td>
                                          <td className="py-2 px-3 font-semibold text-gray-700 dark:text-gray-300">
                                            {d.label}
                                          </td>
                                          <td className="py-2 px-3 font-mono text-[11px] text-gray-500 dark:text-gray-400 max-w-[150px] truncate">
                                            {d.currentValue ? d.currentValue : <span className="text-amber-600 dark:text-amber-400 italic">(Missing)</span>}
                                          </td>
                                          <td className="py-2 px-3 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 max-w-[200px] truncate">
                                            {d.inspireValue}
                                          </td>
                                          <td className="py-2 px-3">
                                            {d.status === 'missing' ? (
                                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                                                Missing &rarr; Fill
                                              </span>
                                            ) : (
                                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300">
                                                Mismatch &rarr; Fix
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                </tbody>
                              </table>
                            </div>

                            {/* Per-Entry Action */}
                            <div className="flex justify-end pt-2">
                              <button
                                type="button"
                                onClick={() => handleApplySingle(res)}
                                disabled={selectedCount === 0}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                                  selectedCount > 0
                                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                                    : 'bg-gray-100 dark:bg-slate-800 text-gray-400 cursor-not-allowed'
                                }`}
                              >
                                <IconCheck className="w-3.5 h-3.5" />
                                <span>Apply to this paper ({selectedCount} field{selectedCount === 1 ? '' : 's'})</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Verified Banner */}
                        {isVerified && (
                          <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 mt-2 pt-2 border-t border-black/5 dark:border-white/5">
                            <IconCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>All volume, year, page, and journal data match Inspire HEP.</span>
                          </div>
                        )}

                        {/* Not found info */}
                        {isNotFound && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-black/5 dark:border-white/5">
                            No match found on Inspire HEP. If this is a high-energy physics paper, try adding its DOI or arXiv eprint.
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setStep('select')}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  &larr; Re-run or Change Platform
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                  >
                    Close
                  </button>
                  {report.stats.issuesCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleApplyAllSelected(false)}
                      className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition-colors flex items-center gap-1.5"
                    >
                      <IconCheck className="w-4 h-4" />
                      <span>Apply All Updates ({report.stats.issuesCount})</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </motion.div>
    </div>
  );
}

