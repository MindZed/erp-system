"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { createCategory, updateCategory, deleteCategory } from "@/actions/leads/category.actions";
import { CategoryIcon, AVAILABLE_ICONS } from "./CategoryIcon";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";

const PRESET_COLORS = [
  { name: "Orange", hex: "#f97316" },
  { name: "Cyan", hex: "#06b6d4" },
  { name: "Purple", hex: "#8b5cf6" },
  { name: "Yellow", hex: "#eab308" },
  { name: "Pink", hex: "#ec4899" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Blue", hex: "#3b82f6" },
  { name: "Rose", hex: "#f43f5e" },
  { name: "Indigo", hex: "#6366f1" },
  { name: "Teal", hex: "#14b8a6" },
  { name: "Lime", hex: "#84cc16" },
  { name: "Fuchsia", hex: "#d946ef" },
];

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryToEdit?: {
    id: string;
    name: string;
    description: string | null;
    color: string | null;
    icon: string | null;
    _count?: { leads: number };
  } | null;
  onSuccess: () => void;
}

export default function CategoryModal({
  isOpen,
  onClose,
  categoryToEdit,
  onSuccess,
}: CategoryModalProps) {
  const isEditing = Boolean(categoryToEdit);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#3b82f6");
  const [icon, setIcon] = useState("building");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (categoryToEdit) {
      setName(categoryToEdit.name || "");
      setDescription(categoryToEdit.description || "");
      setColor(categoryToEdit.color || "#3b82f6");
      setIcon(categoryToEdit.icon || "building");
    } else {
      setName("");
      setDescription("");
      setColor("#3b82f6");
      setIcon("building");
    }
  }, [categoryToEdit, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditing && categoryToEdit) {
        await updateCategory(categoryToEdit.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          color,
          icon,
        });
        toast.success(`Category "${name}" updated successfully!`);
      } else {
        await createCategory({
          name: name.trim(),
          description: description.trim() || undefined,
          color,
          icon,
        });
        toast.success(`Category "${name}" created successfully!`);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to save category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteClick = () => {
    if (!categoryToEdit) return;
    if (categoryToEdit._count && categoryToEdit._count.leads > 0) {
      toast.error(`Cannot delete category with ${categoryToEdit._count.leads} existing lead(s).`);
      return;
    }
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (!categoryToEdit) return;
    setIsDeleting(true);
    try {
      await deleteCategory(categoryToEdit.id);
      toast.success("Category deleted successfully");
      setShowDeleteConfirm(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete category");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-[#111111] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden z-10 my-8"
          >
            {/* Top Glow bar with chosen color */}
            <div
              className="absolute top-0 left-0 right-0 h-1.5 transition-all duration-300"
              style={{ backgroundColor: color }}
            />

            {/* Modal Header */}
            <div className="flex items-start justify-between pb-5 border-b border-white/10">
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full inline-block shadow-lg"
                    style={{ backgroundColor: color }}
                  />
                  {isEditing ? "Edit Category" : "Create New Category"}
                </h2>
                <p className="text-white/40 text-xs mt-1">
                  Configure the industry vertical name, icon, and dynamic card theme.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white flex items-center justify-center transition-all"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Category Name */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                    Category Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Real Estate & Builders, Education & Coaching"
                    className="w-full bg-[#181818] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-red-500/50 transition-all"
                  />
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g., Manage leads for real estate developers & agencies"
                    className="w-full bg-[#181818] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-red-500/50 transition-all"
                  />
                </div>

                {/* Icon Selector */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                    Sector Icon
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-44 overflow-y-auto pr-1">
                    {AVAILABLE_ICONS.map((item) => {
                      const isSelected = icon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setIcon(item.id)}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? "bg-white/15 border-white/30 text-white shadow-md"
                              : "bg-white/[0.03] border-white/5 text-white/50 hover:bg-white/[0.08] hover:text-white"
                          }`}
                        >
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: isSelected ? `${color}30` : "rgba(255,255,255,0.05)",
                              color: isSelected ? color : "currentColor",
                            }}
                          >
                            <CategoryIcon iconName={item.id} className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-semibold truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Color Adder / Picker */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-white/70 uppercase tracking-wider">
                      Card Theme Color
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-white/50 uppercase">{color}</span>
                      <div
                        className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                        style={{ backgroundColor: color }}
                      />
                    </div>
                  </div>

                  {/* Preset color swatches */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {PRESET_COLORS.map((preset) => {
                      const isSelected = color.toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setColor(preset.hex)}
                          title={preset.name}
                          className={`w-7 h-7 rounded-lg transition-transform relative flex items-center justify-center ${
                            isSelected ? "scale-110 ring-2 ring-white shadow-lg" : "hover:scale-105 opacity-80 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        >
                          {isSelected && (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-black font-bold" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom color adder input */}
                  <div className="flex items-center gap-3 bg-[#181818] border border-white/10 rounded-xl p-2.5">
                    <div className="relative flex items-center justify-center">
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 opacity-0 absolute inset-0 z-10"
                      />
                      <div
                        className="w-8 h-8 rounded-lg border border-white/20 shadow-inner flex items-center justify-center"
                        style={{ backgroundColor: color }}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white/80 mix-blend-difference" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4 4 4 0 014-4h1v1a5 5 0 005 5h1v1a4 4 0 01-4 4H7zM17 3a4 4 0 014 4 4 4 0 01-4 4h-1V10a5 5 0 00-5-5H10V4a4 4 0 014-4h3z" />
                        </svg>
                      </div>
                    </div>

                    <div className="flex-1">
                      <input
                        type="text"
                        value={color}
                        onChange={(e) => {
                          let val = e.target.value;
                          if (!val.startsWith("#")) val = "#" + val;
                          setColor(val);
                        }}
                        placeholder="#3b82f6"
                        maxLength={7}
                        className="w-full bg-transparent text-white font-mono text-sm uppercase focus:outline-none"
                      />
                    </div>
                    <span className="text-white/40 text-xs pr-2">Custom Color Adder</span>
                  </div>
                </div>

                {/* Live Card Preview */}
                <div className="sm:col-span-2 pt-2">
                  <span className="block text-[10px] font-black text-white/40 uppercase tracking-widest mb-2.5">
                    Live Card Theme Preview
                  </span>

                  <div className="bg-white/5 border border-white/10 rounded-2xl p-5 relative overflow-hidden transition-all shadow-xl">
                    <div
                      className="absolute top-0 right-0 w-32 h-32 opacity-15 rounded-bl-full -mr-10 -mt-10 transition-all duration-300 pointer-events-none"
                      style={{ backgroundColor: color }}
                    />
                    <div
                      className="absolute inset-x-0 bottom-0 h-0.5"
                      style={{ backgroundColor: color }}
                    />

                    <div className="flex items-center gap-4 mb-4">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-lg transition-all duration-300"
                        style={{ backgroundColor: `${color}20`, color: color }}
                      >
                        <CategoryIcon iconName={icon} className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-white font-bold text-base truncate">
                          {name.trim() || "Category Name"}
                        </h4>
                        <p className="text-white/40 text-xs mt-0.5 truncate">
                          {description.trim() || "Manage leads in this sector"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
                      <div className="flex flex-col">
                        <span className="text-white/40 text-[9px] font-black uppercase tracking-wider">
                          Total Leads
                        </span>
                        <span className="text-white font-mono text-xl mt-0.5">
                          {categoryToEdit?._count?.leads || 0}
                        </span>
                      </div>
                      <div
                        className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                        style={{ backgroundColor: `${color}15`, color: color }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
                        Active Theme
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
                {isEditing ? (
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    disabled={isDeleting || isSubmitting}
                    className="w-full sm:w-auto px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-red-500/20 disabled:opacity-50"
                  >
                    {isDeleting ? "Deleting..." : "Delete Category"}
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-white/10"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || isDeleting}
                    className="px-6 py-2.5 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg disabled:opacity-50 flex items-center gap-2"
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 8px 20px -4px ${color}50`,
                    }}
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : isEditing ? (
                      "Save Changes"
                    ) : (
                      "+ Create Category"
                    )}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Luxury Confirmation Modal */}
      <HeroConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Category"
        description={`Are you sure you want to delete the category "${categoryToEdit?.name}"?`}
        confirmText="Delete Category"
        isDanger={true}
        isLoading={isDeleting}
      />
    </AnimatePresence>
  );
}

