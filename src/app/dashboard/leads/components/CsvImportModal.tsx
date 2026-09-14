"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { previewCsvData, importLeadsFromCsv } from "@/actions/leads/lead-import.actions";
import HeroSelect from "@/app/components/ui/HeroSelect";

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: { id: string; name: string }[];
  defaultCategoryId?: string;
  onSuccess?: () => void;
}

export default function CsvImportModal({
  isOpen,
  onClose,
  categories,
  defaultCategoryId,
  onSuccess,
}: CsvImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [csvContent, setCsvContent] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>(defaultCategoryId || "AUTO");
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [previewData, setPreviewData] = useState<any | null>(null);

  const resetState = () => {
    setFile(null);
    setCsvContent("");
    setPreviewData(null);
    setIsLoadingPreview(false);
    setIsImporting(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith(".csv")) {
      toast.error("Please upload a valid .csv file");
      return;
    }

    setFile(selectedFile);
    setIsLoadingPreview(true);

    try {
      const text = await selectedFile.text();
      setCsvContent(text);
      const preview = await previewCsvData(text);
      setPreviewData(preview);
    } catch (err: any) {
      toast.error(err.message || "Failed to parse CSV file");
      setFile(null);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleExecuteImport = async () => {
    if (!csvContent) return;

    setIsImporting(true);
    try {
      const targetCatId = selectedCategory === "AUTO" ? undefined : selectedCategory;
      const result = await importLeadsFromCsv(csvContent, targetCatId);

      toast.success(
        `Import complete! ${result.createdCount} created, ${result.updatedCount} updated.`
      );
      if (result.errors.length > 0) {
        toast.error(`${result.errors.length} rows had issues. Check logs.`);
      }

      onSuccess?.();
      handleClose();
    } catch (err: any) {
      toast.error(err.message || "Import failed");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-[#121214] border border-white/10 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        >
          {/* Modal Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                <span>📁</span> Import Leads via CSV
              </h2>
              <p className="text-white/40 text-xs mt-1">
                Upload your CSV leads file. Extra columns and custom messages are automatically supported.
              </p>
            </div>
            <button
              onClick={handleClose}
              className="text-white/40 hover:text-white p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {/* Category Selector */}
            <div>
              <label className="text-xs font-bold text-white/60 uppercase mb-2 block">
                Target Category
              </label>
              <HeroSelect
                value={selectedCategory}
                onChange={(val: any) =>
                  setSelectedCategory(typeof val === "string" ? val : val?.target?.value)
                }
                options={[
                  { value: "AUTO", label: "⚡ Auto-detect from CSV 'Category' column or create new" },
                  ...categories.map((c) => ({ value: c.id, label: `📁 ${c.name}` })),
                ]}
              />
            </div>

            {/* Dropzone */}
            {!file ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-white/20 hover:border-red-500/50 rounded-2xl p-8 text-center cursor-pointer transition-all bg-white/[0.02] hover:bg-white/[0.04] group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 mx-auto flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                  📥
                </div>
                <h3 className="text-white font-bold text-sm">Click to choose a CSV file</h3>
                <p className="text-white/40 text-xs mt-1">Supports standard CSV files with unlimited rows</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2 text-[10px] text-white/30 uppercase tracking-widest font-mono">
                  <span>Name</span> • <span>Email</span> • <span>Phone/WhatsApp</span> • <span>Custom Messages</span> • <span>Any Extra Columns</span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* File Selected Badge */}
                <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">📄</span>
                    <div>
                      <p className="text-white font-bold text-sm">{file.name}</p>
                      <p className="text-white/40 text-xs">
                        {(file.size / 1024).toFixed(1)} KB • {previewData?.totalRows || 0} rows detected
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setFile(null);
                      setPreviewData(null);
                    }}
                    className="text-xs text-red-400 hover:text-red-300 font-bold uppercase tracking-wider"
                  >
                    Change File
                  </button>
                </div>

                {/* Preview Table */}
                {isLoadingPreview ? (
                  <div className="p-8 text-center text-white/40 text-sm animate-pulse">
                    Parsing CSV columns &amp; generating preview...
                  </div>
                ) : previewData ? (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-white/60 uppercase tracking-wider">
                        Detected Columns ({previewData.headers.length})
                      </span>
                      <span className="text-xs text-green-400 font-mono font-bold">
                        Showing first 5 preview rows
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {previewData.headers.map((h: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-[11px] font-mono text-white/80"
                        >
                          {h}
                        </span>
                      ))}
                    </div>

                    <div className="border border-white/10 rounded-xl overflow-x-auto bg-black/40">
                      <table className="w-full text-left text-xs text-white/80">
                        <thead className="bg-white/5 text-white/40 uppercase font-mono text-[10px]">
                          <tr>
                            <th className="p-3">Name</th>
                            <th className="p-3">Contact</th>
                            <th className="p-3">Company</th>
                            <th className="p-3">Category</th>
                            <th className="p-3">Extra Fields</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {previewData.preview.map((row: any, i: number) => (
                            <tr key={i} className="hover:bg-white/[0.02]">
                              <td className="p-3 font-bold text-white">
                                {row.firstName} {row.lastName || ""}
                              </td>
                              <td className="p-3 font-mono text-[11px]">
                                <div>{row.phone || "-"}</div>
                                <div className="text-white/40">{row.email || "-"}</div>
                              </td>
                              <td className="p-3">{row.companyName || "-"}</td>
                              <td className="p-3 text-blue-400">{row.categoryName || "Default"}</td>
                              <td className="p-3 text-white/40 text-[11px]">
                                {Object.keys(row.customFields).length > 0
                                  ? `${Object.keys(row.customFields).length} dynamic fields`
                                  : "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-6 border-t border-white/10 flex items-center justify-end gap-3 bg-white/[0.01]">
            <button
              onClick={handleClose}
              className="px-5 py-2.5 rounded-xl text-white/60 hover:text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExecuteImport}
              disabled={!file || isImporting || isLoadingPreview}
              className="px-6 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20 flex items-center gap-2"
            >
              {isImporting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Importing Leads...
                </>
              ) : (
                `Import ${previewData?.totalRows ? `${previewData.totalRows} Leads` : "Now"}`
              )}
            </button>
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
}
