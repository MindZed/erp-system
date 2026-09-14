"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { CategoryIcon } from "./CategoryIcon";
import CategoryModal from "./CategoryModal";
import CsvImportModal from "./CsvImportModal";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  _count?: { leads: number };
}

export default function LeadDashboardClient({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);

  const handleOpenCreate = () => {
    setCategoryToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, category: Category) => {
    e.preventDefault();
    e.stopPropagation();
    setCategoryToEdit(category);
    setIsModalOpen(true);
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full relative">
      {/* Top Data Fetching Loader Bar */}
      {isPending && (
        <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
          <div className="h-[2px] bg-[#ef4444] shadow-[0_1px_8px_rgba(239,68,68,0.7)] animate-pulse" />
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-wider">Lead Management</h1>
          <p className="text-white/40 text-sm mt-1">Select an industry vertical to view and manage leads.</p>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setIsCsvImportOpen(true)}
            className="px-4 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-emerald-500/30 flex items-center gap-2 shadow-sm"
          >
            <span>📥</span> Import CSV
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-white/10 flex items-center gap-2 shadow-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            + New Category
          </button>

          <Link
            href="/dashboard/leads/new"
            className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20"
          >
            + New Lead
          </Link>
        </div>
      </div>

      {/* Categories Grid */}
      {categories.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category) => {
            const cardColor = category.color || "#3b82f6";
            return (
              <Link 
                key={category.id} 
                href={`/dashboard/leads/categories/${category.id}`}
                className="group block"
              >
                <motion.div 
                  whileHover={{ y: -5 }}
                  className="bg-white/5 border border-white/10 hover:border-white/20 rounded-2xl p-6 transition-all h-full relative overflow-hidden flex flex-col justify-between"
                  style={{
                    boxShadow: `0 10px 30px -15px ${cardColor}25`,
                  }}
                >
                  {/* Dynamic background corner glow */}
                  <div 
                    className="absolute top-0 right-0 w-32 h-32 opacity-15 rounded-bl-full -mr-10 -mt-10 transition-transform duration-300 group-hover:scale-125 pointer-events-none"
                    style={{ backgroundColor: cardColor }}
                  />

                  {/* Top line accent */}
                  <div
                    className="absolute top-0 left-0 right-0 h-1 transition-all duration-300 group-hover:h-1.5"
                    style={{ backgroundColor: cardColor }}
                  />
                  
                  <div>
                    {/* Icon & Details row */}
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3.5">
                        <div 
                          className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-lg transition-transform duration-300 group-hover:scale-105"
                          style={{ backgroundColor: `${cardColor}20`, color: cardColor }}
                        >
                          <CategoryIcon iconName={category.icon || category.slug} className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="text-white font-bold text-lg group-hover:text-white transition-colors">
                            {category.name}
                          </h3>
                          <p className="text-white/40 text-xs mt-0.5 line-clamp-1">
                            {category.description || "Manage leads in this sector"}
                          </p>
                        </div>
                      </div>

                      {/* Edit category gear/button */}
                      <button
                        type="button"
                        onClick={(e) => handleOpenEdit(e, category)}
                        title="Edit Category & Theme"
                        className="w-8 h-8 rounded-lg bg-white/0 hover:bg-white/10 text-white/30 hover:text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 shrink-0"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  
                  {/* Footer with Lead counts & arrow */}
                  <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-white/40 text-[10px] font-black uppercase tracking-wider">Total Leads</span>
                      <span className="text-white font-mono text-2xl mt-1">{category._count?.leads || 0}</span>
                    </div>
                    
                    <div 
                      className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center text-white/40 group-hover:text-white transition-all"
                      style={{
                        backgroundColor: "rgba(255,255,255,0.05)",
                      }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </motion.div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center text-white/50 mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-white font-bold text-lg mb-1">No Categories Yet</h3>
          <p className="text-white/40 text-sm mb-6">Create your first industry category to start organizing leads.</p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20"
          >
            + Create First Category
          </button>
        </div>
      )}

      {/* Category Modal for Create & Edit */}
      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categoryToEdit={categoryToEdit}
        onSuccess={() => {
          startTransition(() => {
            router.refresh();
          });
        }}
      />

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={isCsvImportOpen}
        onClose={() => setIsCsvImportOpen(false)}
        categories={categories}
        onSuccess={() => {
          startTransition(() => {
            router.refresh();
          });
        }}
      />
    </div>
  );
}
