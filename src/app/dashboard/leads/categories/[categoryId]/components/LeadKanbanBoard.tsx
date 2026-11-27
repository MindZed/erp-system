"use client";

import React from "react";
import Link from "next/link";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { LeadPriority, LeadStatus } from "@prisma/client";
import toast from "react-hot-toast";
import { updateLeadStage } from "@/actions/leads/lead.actions";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface KanbanStageConfig {
  status: LeadStatus;
  label: string;
  dotColor: string;
  badgeClass: string;
}

const KANBAN_STAGES: KanbanStageConfig[] = [
  {
    status: LeadStatus.NEW,
    label: "New",
    dotColor: "bg-text-secondary",
    badgeClass: "bg-surface-card text-text-secondary border-border-subtle",
  },
  {
    status: LeadStatus.CONTACTED,
    label: "Contacted",
    dotColor: "bg-status-info",
    badgeClass: "bg-status-info/10 text-status-info border-status-info/20",
  },
  {
    status: LeadStatus.QUALIFIED,
    label: "Qualified",
    dotColor: "bg-status-warning",
    badgeClass: "bg-status-warning/10 text-status-warning border-status-warning/20",
  },
  {
    status: LeadStatus.PROPOSAL,
    label: "Proposal",
    dotColor: "bg-primary",
    badgeClass: "bg-primary/10 text-primary border-primary/20",
  },
  {
    status: LeadStatus.NEGOTIATION,
    label: "Negotiation",
    dotColor: "bg-action-red",
    badgeClass: "bg-action-red/10 text-action-red border-action-red/20",
  },
  {
    status: LeadStatus.WON,
    label: "Won",
    dotColor: "bg-status-success",
    badgeClass: "bg-status-success/10 text-status-success border-status-success/20",
  },
  {
    status: LeadStatus.LOST,
    label: "Lost",
    dotColor: "bg-text-muted",
    badgeClass: "bg-surface-elevated text-text-muted border-border-subtle",
  },
];

const PRIORITY_BADGE: Record<string, string> = {
  HOT: "bg-status-danger/15 text-status-danger border border-status-danger/30",
  HIGH: "bg-status-warning/15 text-status-warning border border-status-warning/30",
  MEDIUM: "bg-surface-elevated text-text-secondary border border-border-subtle",
  LOW: "bg-surface-elevated text-text-muted border border-border-subtle",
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
      <div className="flex gap-4 overflow-x-auto pb-4 items-start select-none">
        {KANBAN_STAGES.map((stage) => {
          const columnLeads = leads.filter((l) => l.status === stage.status);
          const columnTotalValue = columnLeads.reduce(
            (sum, l) => sum + (l.estimatedValue || 0),
            0
          );

          return (
            <div
              key={stage.status}
              className="min-w-[280px] w-[280px] shrink-0 bg-surface-panel border border-border-subtle rounded-xl flex flex-col max-h-[74vh] overflow-hidden shadow-sm"
            >
              {/* Stage Header */}
              <div className="px-3.5 py-3 border-b border-border-subtle flex items-center justify-between bg-surface-elevated/40">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${stage.dotColor}`} />
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-primary">
                    {stage.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-data-mono font-medium border ${stage.badgeClass}`}
                  >
                    {columnLeads.length}
                  </span>
                </div>
                {columnTotalValue > 0 && (
                  <span className="font-data-mono text-[11px] text-text-muted">
                    <CurrencyValue value={columnTotalValue} currency="INR" />
                  </span>
                )}
              </div>

              {/* Droppable Stage Area */}
              <Droppable droppableId={stage.status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`p-2.5 space-y-2.5 overflow-y-auto min-h-[200px] transition-colors ${
                      snapshot.isDraggingOver ? "bg-action-red/[0.04]" : ""
                    }`}
                  >
                    {columnLeads.map((lead, index) => (
                      <Draggable key={lead.id} draggableId={lead.id} index={index}>
                        {(dragProvided, dragSnapshot) => (
                          <article
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={`p-3.5 rounded-lg bg-surface-card border transition-all cursor-pointer group shadow-sm ${
                              dragSnapshot.isDragging
                                ? "border-action-red shadow-[0_10px_30px_rgba(228,0,20,0.35)] rotate-1 bg-surface-elevated"
                                : "border-border-subtle hover:border-border-accent/60"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <div>
                                <Link
                                  href={`/dashboard/leads/${lead.id}`}
                                  className="text-xs font-headline-sm font-semibold text-text-primary group-hover:text-action-red transition-colors line-clamp-1"
                                >
                                  {lead.firstName} {lead.lastName || ""}
                                </Link>
                                {lead.companyName && (
                                  <p className="text-[11px] text-text-muted truncate mt-0.5">
                                    {lead.companyName}
                                  </p>
                                )}
                              </div>
                              <span
                                className={`text-[10px] font-data-mono font-semibold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                  PRIORITY_BADGE[lead.priority as LeadPriority] ||
                                  PRIORITY_BADGE.MEDIUM
                                }`}
                              >
                                {lead.priority || "MED"}
                              </span>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-border-subtle/50 text-xs">
                              <span className="font-data-mono text-text-muted text-[11px]">
                                Score:{" "}
                                <strong className="text-text-secondary font-medium">
                                  {lead.score ?? 50}/100
                                </strong>
                              </span>
                              {lead.estimatedValue ? (
                                <span className="font-data-mono font-medium text-text-primary text-[11px]">
                                  <CurrencyValue
                                    value={lead.estimatedValue}
                                    currency={lead.currency || "INR"}
                                  />
                                </span>
                              ) : null}
                            </div>

                            <div className="mt-2 flex items-center justify-between text-body-sm text-text-muted pt-1">
                              <span className="font-data-mono text-[10px]">
                                {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString("en-GB") : ""}
                              </span>
                              <div className="flex items-center gap-2">
                                {stage.status === LeadStatus.WON &&
                                  !lead.convertedToClientId && (
                                    <button
                                      type="button"
                                      onClick={() => onPromptConvertWonLead(lead)}
                                      className="px-2 py-0.5 rounded bg-status-success/20 text-status-success border border-status-success/30 hover:bg-status-success/30 font-body-sm font-semibold uppercase tracking-wider text-[10px]"
                                    >
                                      Convert
                                    </button>
                                  )}
                                <Link
                                  href={`/dashboard/leads/${lead.id}`}
                                  className="text-[11px] text-text-secondary group-hover:text-action-red font-medium flex items-center gap-0.5 transition-colors"
                                >
                                  <span>Chat</span>
                                  <span className="material-symbols-outlined text-[13px]">
                                    arrow_forward
                                  </span>
                                </Link>
                              </div>
                            </div>
                          </article>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {columnLeads.length === 0 && !snapshot.isDraggingOver && (
                      <div className="py-8 text-center text-[10px] font-data-mono uppercase tracking-widest text-text-muted">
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
