"use client";

import Link from "next/link";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { LeadPriority, LeadStatus } from "@prisma/client";
import toast from "react-hot-toast";
import { updateLeadStage } from "@/actions/leads/lead.actions";

interface KanbanStageConfig {
  status: LeadStatus;
  label: string;
  accentClass: string;
  badgeClass: string;
}

const KANBAN_STAGES: KanbanStageConfig[] = [
  {
    status: LeadStatus.NEW,
    label: "New",
    accentClass: "border-t-sky-500",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  {
    status: LeadStatus.CONTACTED,
    label: "Contacted",
    accentClass: "border-t-amber-500",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  {
    status: LeadStatus.QUALIFIED,
    label: "Qualified",
    accentClass: "border-t-indigo-500",
    badgeClass: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  },
  {
    status: LeadStatus.PROPOSAL,
    label: "Proposal",
    accentClass: "border-t-purple-500",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
  {
    status: LeadStatus.NEGOTIATION,
    label: "Negotiation",
    accentClass: "border-t-orange-500",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  },
  {
    status: LeadStatus.WON,
    label: "Won",
    accentClass: "border-t-emerald-500",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  {
    status: LeadStatus.LOST,
    label: "Lost",
    accentClass: "border-t-red-500",
    badgeClass: "bg-red-500/15 text-red-300 border-red-500/30",
  },
];

const PRIORITY_STYLE: Record<string, string> = {
  HOT: "bg-red-500/20 text-red-300 border-red-500/30",
  HIGH: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  MEDIUM: "bg-white/10 text-white/60 border-white/15",
  LOW: "bg-white/5 text-white/40 border-white/10",
};

interface LeadKanbanBoardProps {
  leads: any[];
  onLeadsChange: (updated: any[]) => void;
  onPromptConvertWonLead: (lead: any) => void;
}

export default function LeadKanbanBoard({
  leads,
  onLeadsChange,
  onPromptConvertWonLead,
}: LeadKanbanBoardProps) {
  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    const nextStatus = destination.droppableId as LeadStatus;
    const movedLead = leads.find((l) => l.id === draggableId);
    if (!movedLead) return;

    const previousLeads = leads;
    const optimistic = leads.map((l) =>
      l.id === draggableId ? { ...l, status: nextStatus } : l
    );
    onLeadsChange(optimistic);

    try {
      await updateLeadStage(draggableId, nextStatus);
      toast.success(`Moved ${movedLead.firstName} to ${nextStatus}`);

      if (nextStatus === LeadStatus.WON && !movedLead.convertedToClientId) {
        onPromptConvertWonLead({ ...movedLead, status: nextStatus });
      }
    } catch (err: any) {
      onLeadsChange(previousLeads);
      toast.error(err?.message || "Failed to update lead pipeline stage.");
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4 items-start">
        {KANBAN_STAGES.map((stage) => {
          const columnLeads = leads.filter((l) => l.status === stage.status);
          return (
            <div
              key={stage.status}
              className={`min-w-[270px] w-[270px] shrink-0 bg-[#131313]/85 border border-white/10 border-t-2 ${stage.accentClass} rounded-2xl flex flex-col max-h-[72vh]`}
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-widest text-white">
                  {stage.label}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${stage.badgeClass}`}
                >
                  {columnLeads.length}
                </span>
              </div>

              <Droppable droppableId={stage.status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`p-3 space-y-2.5 overflow-y-auto min-h-[180px] transition-colors ${
                      snapshot.isDraggingOver ? "bg-red-500/[0.06]" : ""
                    }`}
                  >
                    {columnLeads.map((lead, index) => (
                      <Draggable key={lead.id} draggableId={lead.id} index={index}>
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={`p-3.5 rounded-xl bg-black/50 border transition-all select-none ${
                              dragSnapshot.isDragging
                                ? "border-red-500 shadow-[0_10px_30px_rgba(239,68,68,0.25)] rotate-1"
                                : "border-white/10 hover:border-white/25"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <Link
                                href={`/dashboard/leads/${lead.id}`}
                                className="text-xs font-bold text-white hover:text-red-400 transition-colors line-clamp-1"
                              >
                                {lead.firstName} {lead.lastName || ""}
                              </Link>
                              <span
                                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border shrink-0 ${
                                  PRIORITY_STYLE[lead.priority as LeadPriority] ||
                                  PRIORITY_STYLE.MEDIUM
                                }`}
                              >
                                {lead.priority}
                              </span>
                            </div>

                            {lead.companyName && (
                              <p className="text-[11px] text-white/60 truncate mb-2">
                                {lead.companyName}
                              </p>
                            )}

                            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] font-mono text-white/45">
                              <span>Score: {lead.score ?? 0}</span>
                              <div className="flex items-center gap-2">
                                {stage.status === LeadStatus.WON &&
                                  !lead.convertedToClientId && (
                                    <button
                                      type="button"
                                      onClick={() => onPromptConvertWonLead(lead)}
                                      className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 font-sans font-bold uppercase tracking-wider text-[9px]"
                                    >
                                      Convert
                                    </button>
                                  )}
                                <Link
                                  href={`/dashboard/leads/${lead.id}`}
                                  className="text-white/60 hover:text-white transition-colors"
                                  title="Open Conversation & Details"
                                >
                                  Chat →
                                </Link>
                              </div>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {columnLeads.length === 0 && !snapshot.isDraggingOver && (
                      <div className="py-8 text-center text-[10px] font-mono uppercase tracking-widest text-white/20">
                        Drop Lead Here
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}
