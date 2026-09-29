// src/app/dashboard/recon/components/ClusterManagerModal.tsx
"use client";

import { useState } from "react";
import { ReconClusterItem } from "@/lib/recon/types";
import {
  createReconCluster,
  updateReconCluster,
  deleteReconCluster,
} from "@/actions/recon/recon.actions";
import toast from "react-hot-toast";

interface ClusterManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  clusters: ReconClusterItem[];
  onClustersUpdated: (clusters: ReconClusterItem[]) => void;
}

export default function ClusterManagerModal({
  isOpen,
  onClose,
  clusters,
  onClustersUpdated,
}: ClusterManagerModalProps) {
  const [newClusterName, setNewClusterName] = useState("");
  const [newClusterCity, setNewClusterCity] = useState("Kolkata");
  const [newClusterDesc, setNewClusterDesc] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editDesc, setEditDesc] = useState("");

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClusterName.trim()) {
      toast.error("Please enter a cluster or area name");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await createReconCluster({
        name: newClusterName.trim(),
        city: newClusterCity.trim(),
        description: newClusterDesc.trim() || undefined,
      });

      if (res.success) {
        toast.success(`Cluster "${res.cluster.name}" created!`);
        onClustersUpdated([...clusters, res.cluster]);
        setNewClusterName("");
        setNewClusterDesc("");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to create cluster");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (cluster: ReconClusterItem) => {
    setEditingId(cluster.id);
    setEditName(cluster.name);
    setEditCity(cluster.city || "Kolkata");
    setEditDesc(cluster.description || "");
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) {
      toast.error("Cluster name cannot be empty");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await updateReconCluster(id, {
        name: editName.trim(),
        city: editCity.trim(),
        description: editDesc.trim() || undefined,
      });

      if (res.success) {
        toast.success("Cluster updated!");
        onClustersUpdated(
          clusters.map((c) => (c.id === id ? { ...c, ...res.cluster } : c))
        );
        setEditingId(null);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update cluster");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete cluster "${name}"?`)) return;

    try {
      setIsSubmitting(true);
      const res = await deleteReconCluster(id);
      if (res.success) {
        toast.success(`Cluster "${name}" removed`);
        onClustersUpdated(clusters.filter((c) => c.id !== id));
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete cluster");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl bg-zGrey-1 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="flex justify-between items-start border-b border-white/10 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-black uppercase tracking-wider mb-2">
              📍 Area & Cluster Management
            </div>
            <h2 className="text-xl font-black text-white uppercase tracking-wide">
              Manage Target Clusters
            </h2>
            <p className="text-xs text-white/50 mt-1">
              Add custom business areas, market streets, or survey zones dynamically.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/40 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Add New Cluster Form */}
        <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
          <span className="text-xs font-black uppercase tracking-wider text-white/80 block">
            + Add New Cluster / Area
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newClusterName}
              onChange={(e) => setNewClusterName(e.target.value)}
              placeholder="e.g. Park Street & Ripon St"
              className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs placeholder:text-white/30 focus:border-red-500 focus:outline-none"
              required
            />
            <input
              type="text"
              value={newClusterCity}
              onChange={(e) => setNewClusterCity(e.target.value)}
              placeholder="City (e.g. Kolkata)"
              className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs placeholder:text-white/30 focus:border-red-500 focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={newClusterDesc}
            onChange={(e) => setNewClusterDesc(e.target.value)}
            placeholder="Optional notes: e.g. High density cafe & nightlife cluster"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs placeholder:text-white/30 focus:border-red-500 focus:outline-none"
          />
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isSubmitting || !newClusterName.trim()}
              className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider transition-all"
            >
              {isSubmitting ? "Adding..." : "+ Save Cluster"}
            </button>
          </div>
        </form>

        {/* Existing Clusters List */}
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          <span className="text-xs font-bold uppercase tracking-wider text-white/50 block mb-2">
            Active Clusters ({clusters.length})
          </span>

          {clusters.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-white/5 border border-white/5 text-xs text-white/40">
              No clusters configured yet. Add your first area above!
            </div>
          ) : (
            clusters.map((cluster) => {
              const isEditing = editingId === cluster.id;

              if (isEditing) {
                return (
                  <div
                    key={cluster.id}
                    className="p-3.5 rounded-xl bg-white/10 border border-white/20 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-black/60 border border-white/20 text-white text-xs"
                      />
                      <input
                        type="text"
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-black/60 border border-white/20 text-white text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Notes / Area details"
                      className="w-full px-3 py-1.5 rounded-lg bg-black/60 border border-white/20 text-white text-xs"
                    />
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 rounded-lg bg-white/10 text-white text-[11px]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveEdit(cluster.id)}
                        disabled={isSubmitting}
                        className="px-3 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-bold"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={cluster.id}
                  className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-white block">
                      📍 {cluster.name}
                    </span>
                    <span className="text-[11px] text-white/50 block">
                      {cluster.city || "Kolkata"}
                      {cluster.description ? ` • ${cluster.description}` : ""}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStartEdit(cluster)}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 text-[11px] transition-colors"
                      title="Edit Cluster"
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => handleDelete(cluster.id, cluster.name)}
                      className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[11px] transition-colors"
                      title="Delete Cluster"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/10 text-white text-xs font-black uppercase tracking-wider hover:bg-white/20 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
