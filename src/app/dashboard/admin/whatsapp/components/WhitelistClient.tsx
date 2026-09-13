"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { addToWhitelist, removeFromWhitelistAction, updateWhitelist, sendTestMessage } from "@/actions/whatsapp.actions";
import DeleteFormClient from "../../gateway/components/DeleteFormClient";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";

export default function WhitelistClient({ initialWhitelist }: { initialWhitelist: any[] }) {
  const [loading, setLoading] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [testTarget, setTestTarget] = useState<{ id: string; label: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  
  async function handleGeneratePin() {
    setLoading(true);
    try {
      const res = await fetch("/api/whatsapp/pin", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setPin(data.pin);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  function handleTest(id: string, label: string) {
    setTestTarget({ id, label });
  }

  async function executeTest() {
    if (!testTarget) return;
    setIsTesting(true);
    try {
      await sendTestMessage(testTarget.id);
      toast.success("Test message dispatched!");
      setTestTarget(null);
    } catch (err: any) {
      toast.error("Error: " + (err.message || "Failed to dispatch test message"));
    } finally {
      setIsTesting(false);
    }
  }

  function openEditModal(item: any) {
    setEditingItem(item);
    setShowEditModal(true);
  }

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const phone = formData.get("phoneNumber") as string;
    const label = formData.get("label") as string;
    
    try {
      await updateWhitelist(editingItem.id, { phoneNumber: phone, label });
      setShowEditModal(false);
      setEditingItem(null);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const phone = formData.get("phoneNumber") as string;
    const label = formData.get("label") as string;
    
    try {
      await addToWhitelist(phone, label);
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden flex flex-col">
      <div className="p-6 md:p-8 border-b border-white/5 bg-black/40">
        <h2 className="text-xl font-black uppercase tracking-widest text-white/70 mb-2">
          AI Whitelist
        </h2>
        <p className="text-white/40 text-xs">
          Only these numbers will receive automated AI replies from the active demo. Add numbers in E.164 format (e.g., 919876543210).
        </p>
      </div>

      <div className="p-6 md:p-8 flex-1 overflow-y-auto">
        <div className="flex gap-4 mb-8 flex-col xl:flex-row">
          <form onSubmit={handleAdd} className="flex flex-1 gap-4">
            <input 
              type="text" 
              name="phoneNumber" 
              placeholder="Phone (e.g. 919876543210)" 
              required 
              className="flex-1 bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20"
            />
            <input 
              type="text" 
              name="label" 
              placeholder="Label (e.g. Abhinav)" 
              required 
              className="w-1/3 bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20"
            />
            <button 
              type="submit" 
              disabled={loading}
              className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50"
            >
              Add Manually
            </button>
          </form>
          <div className="flex gap-4 items-center">
            <span className="text-white/20 uppercase tracking-widest text-xs font-black">OR</span>
            <button
              onClick={handleGeneratePin}
              disabled={loading}
              className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50"
            >
              Auto-link via PIN
            </button>
          </div>
        </div>

        {pin && (
          <div className="mb-8 p-6 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex flex-col items-center">
            <p className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-4 text-center">
              Ask the user to send this exact text to the bot:
            </p>
            <div className="text-5xl font-black text-white font-mono tracking-[0.2em]">{pin}</div>
            <p className="text-blue-400/50 text-xs mt-4">
              Expires in 10 minutes. The bot will automatically capture their ID and ask for their name!
            </p>
          </div>
        )}

        <div className="space-y-2">
          {initialWhitelist.length === 0 ? (
            <div className="text-center py-8 text-white/30 text-xs font-black uppercase tracking-widest">
              No numbers whitelisted
            </div>
          ) : (
            initialWhitelist.map((item) => (
              <div key={item.id} className="flex justify-between items-center bg-white/5 px-4 py-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                <div>
                  <div className="font-bold text-sm text-white flex items-center gap-2">
                    {item.label}
                    {item.label === "Pending Name" && <span className="animate-pulse w-2 h-2 rounded-full bg-amber-500" title="Waiting for user to reply with their name"></span>}
                  </div>
                  <div className="text-white/40 text-xs font-mono">{item.phoneNumber}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTest(item.id, item.label)}
                    className="text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg border text-blue-400 border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 transition-colors"
                  >
                    Test
                  </button>
                  <button
                    onClick={() => openEditModal(item)}
                    className="text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg border text-white/40 border-white/10 bg-white/5 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    Edit
                  </button>
                  <DeleteFormClient 
                    id={item.id} 
                    action={removeFromWhitelistAction}
                    confirmMessage={`Remove ${item.label} from whitelist?`}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showEditModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1a1a1a] border border-white/10 rounded-[2rem] p-8 w-full max-w-md shadow-2xl">
            <h2 className="text-2xl font-black uppercase tracking-tighter text-white mb-8">Edit Whitelist</h2>
            <form onSubmit={handleEdit} className="space-y-6">
              
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">Phone Number / JID</label>
                <input name="phoneNumber" required defaultValue={editingItem?.phoneNumber} className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white font-mono" />
              </div>
              
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">Label</label>
                <input name="label" required defaultValue={editingItem?.label} className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white" />
              </div>

              <div className="flex gap-4 pt-4 border-t border-white/5">
                <button type="button" onClick={() => setShowEditModal(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white/70 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors border border-white/10">Cancel</button>
                <button type="submit" disabled={loading} className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors border border-emerald-500/30">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <HeroConfirmModal
        isOpen={!!testTarget}
        onClose={() => setTestTarget(null)}
        onConfirm={executeTest}
        title="Send Test Ping"
        description={`Send an immediate test WhatsApp ping to "${testTarget?.label}"?`}
        confirmText="Send Ping"
        isDanger={false}
        isLoading={isTesting}
      />
    </div>
  );
}
