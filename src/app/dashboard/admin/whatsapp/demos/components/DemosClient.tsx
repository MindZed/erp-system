"use client";

import { useState } from "react";
import { createDemoType, deleteDemoTypeAction, activateDemoType, updateDemoType } from "@/actions/whatsapp.actions";
import DeleteFormClient from "../../../gateway/components/DeleteFormClient";

export default function DemosClient({ initialDemos, models }: { initialDemos: any[], models: any[] }) {
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingDemo, setEditingDemo] = useState<any>(null);

  function openCreateModal() {
    setEditingDemo(null);
    setShowModal(true);
  }

  function openEditModal(demo: any) {
    setEditingDemo(demo);
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      systemPrompt: formData.get("systemPrompt") as string,
      businessData: formData.get("businessData") as string,
      greetingMessage: formData.get("greetingMessage") as string,
      faqPairs: formData.get("faqPairs") as string,
      modelName: formData.get("modelName") as string,
      apiKey: formData.get("apiKey") as string,
    };
    
    try {
      if (editingDemo) {
        await updateDemoType(editingDemo.id, data);
      } else {
        await createDemoType(data);
      }
      setShowModal(false);
      setEditingDemo(null);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  async function handleActivate(id: string) {
    setLoading(true);
    try {
      await activateDemoType(id);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  return (
    <div>
      <div className="flex justify-end mb-8">
        <button 
          onClick={openCreateModal}
          className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors shadow-lg shadow-emerald-500/30"
        >
          + Create Demo
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {initialDemos.map(demo => (
          <div key={demo.id} className={`bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border ${demo.isActive ? 'border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.15)]' : 'border-white/5 shadow-2xl'} p-6 md:p-8 flex flex-col relative overflow-hidden group hover:border-white/10 transition-colors`}>
            
            {demo.isActive && (
              <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,1)]"></div>
            )}

            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-black uppercase tracking-tighter text-white">{demo.name}</h3>
                <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">{demo.modelName || "Default Model"}</p>
              </div>
              <div className="flex items-center gap-2">
                {demo.isActive ? (
                   <span className="text-[10px] font-black uppercase tracking-[0.3em] px-3 py-1.5 rounded-full border text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
                     Active
                   </span>
                ) : (
                  <button 
                    onClick={() => handleActivate(demo.id)}
                    disabled={loading}
                    className="text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border text-white/40 border-white/10 bg-white/5 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    Activate
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 mb-8">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-2">System Prompt Preview</p>
              <div className="bg-black/40 p-4 rounded-xl text-xs text-white/60 font-mono h-24 overflow-hidden relative">
                {demo.systemPrompt}
                <div className="absolute bottom-0 left-0 w-full h-12 bg-gradient-to-t from-black/80 to-transparent"></div>
              </div>
            </div>

            <div className="flex justify-between items-center border-t border-white/5 pt-6 mt-auto">
              <span className="text-white/20 text-[10px] font-black uppercase tracking-widest">{new Date(demo.createdAt).toLocaleDateString()}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => openEditModal(demo)}
                  className="text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-xl border text-white/40 border-white/10 bg-white/5 hover:bg-white/10 hover:text-white transition-colors"
                >
                  Edit
                </button>
                <DeleteFormClient 
                  id={demo.id} 
                  action={deleteDemoTypeAction}
                  confirmMessage={`Delete the ${demo.name} demo?`}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1a1a1a] border border-white/10 rounded-[2rem] p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <h2 className="text-2xl font-black uppercase tracking-tighter text-white mb-8">{editingDemo ? 'Edit Demo' : 'Create New Demo'}</h2>
            <form onSubmit={handleSave} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">Demo Name</label>
                  <input name="name" required defaultValue={editingDemo?.name} placeholder="e.g. Luxury Salon" className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white" />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">AI Model</label>
                  <select name="modelName" defaultValue={editingDemo?.modelName} className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white">
                    <option value="">Default (Llama 3.1)</option>
                    {models.map(m => (
                      <option key={m.name} value={m.name}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">System Prompt (Persona)</label>
                <textarea name="systemPrompt" required defaultValue={editingDemo?.systemPrompt} rows={4} placeholder="You are a friendly receptionist at a luxury salon..." className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white font-mono"></textarea>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">Greeting Message (First Contact)</label>
                <textarea name="greetingMessage" defaultValue={editingDemo?.greetingMessage} rows={2} placeholder="Welcome! How can I help you today?" className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white"></textarea>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">Business Data (Services, Pricing, Hours)</label>
                <textarea name="businessData" defaultValue={editingDemo?.businessData} rows={4} placeholder="Haircut: $50&#10;Coloring: $120&#10;Open: Mon-Sat 9AM-8PM" className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white font-mono"></textarea>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">FAQ Pairs (Optional)</label>
                <textarea name="faqPairs" defaultValue={editingDemo?.faqPairs} rows={3} placeholder="Q: Do you offer parking?&#10;A: Yes, free valet." className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white font-mono"></textarea>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2">API Gateway Key (Required for AI Responses)</label>
                <input name="apiKey" type="password" required defaultValue={editingDemo?.apiKey} placeholder={editingDemo?.apiKey ? "••••••••••••••••" : "sk-..."} className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white font-mono" />
              </div>

              <div className="flex gap-4 pt-4 border-t border-white/5">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white/70 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors border border-white/10">Cancel</button>
                <button type="submit" disabled={loading} className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors border border-emerald-500/30">Save Demo</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
