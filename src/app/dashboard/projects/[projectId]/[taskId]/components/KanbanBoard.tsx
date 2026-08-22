"use client";

import { useState, useEffect, useTransition, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { TaskStatus } from "@prisma/client";
import toast from "react-hot-toast";
import { updateBulkSubtaskStatus } from "@/actions/project/project.actions";
import { pusherClient } from "@/lib/pusher";

const formatEnum = (val: string) => val.replace(/_/g, " ");

interface Subtask {
  id: string;
  name: string;
  status: TaskStatus;
  assignedTo?: { name: string | null } | null;
}

interface KanbanBoardProps {
  taskId: string;
  projectId: string;
  initialSubtasks: Subtask[];
}

const COLUMNS: TaskStatus[] = [
  TaskStatus.PENDING,
  TaskStatus.IN_PROGRESS,
  TaskStatus.ON_HOLD,
  TaskStatus.COMPLETED,
];

export default function KanbanBoard({ taskId, projectId, initialSubtasks }: KanbanBoardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isMounted, setIsMounted] = useState(false);

  const [columns, setColumns] = useState<Record<TaskStatus, Subtask[]>>({
    PENDING: [],
    IN_PROGRESS: [],
    ON_HOLD: [],
    COMPLETED: [],
  });
  const [unsavedChanges, setUnsavedChanges] = useState<Record<string, TaskStatus>>({});

  const unsavedChangesRef = useRef(unsavedChanges);
  useEffect(() => {
    unsavedChangesRef.current = unsavedChanges;
  }, [unsavedChanges]);

  const resetBoard = useCallback(() => {
    const initialCols: Record<TaskStatus, Subtask[]> = {
      PENDING: [],
      IN_PROGRESS: [],
      ON_HOLD: [],
      COMPLETED: [],
    };

    initialSubtasks.forEach((st) => {
      if (initialCols[st.status]) {
        initialCols[st.status].push({ ...st });
      }
    });

    setColumns(initialCols);
    setUnsavedChanges({});
  }, [initialSubtasks]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      resetBoard();
    }, 0);
    return () => clearTimeout(timer);
  }, [resetBoard]);

  useEffect(() => {
    const channel = pusherClient.subscribe(`task-${taskId}`);

    channel.bind('board-updated', () => {
      if (Object.keys(unsavedChangesRef.current).length === 0) {
        startTransition(() => {
          router.refresh();
        });
      }
    });

    return () => {
      pusherClient.unsubscribe(`task-${taskId}`);
    };
  }, [taskId, router]);

  if (!isMounted) {
    return <div className="p-10 text-center text-white/40 font-mono animate-pulse">INITIALIZING TACTICAL BOARD...</div>;
  }

  const onDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceCol = source.droppableId as TaskStatus;
    const destCol = destination.droppableId as TaskStatus;

    const newColumns = { ...columns };
    const sourceItems = Array.from(newColumns[sourceCol]);
    const destItems = Array.from(newColumns[destCol]);

    const movedTaskRaw = sourceItems.splice(source.index, 1)[0];
    const movedTask = { ...movedTaskRaw };

    if (sourceCol === destCol) {
      sourceItems.splice(destination.index, 0, movedTask);
      newColumns[sourceCol] = sourceItems;
      setColumns(newColumns);
      return;
    }

    movedTask.status = destCol;
    destItems.splice(destination.index, 0, movedTask);

    newColumns[sourceCol] = sourceItems;
    newColumns[destCol] = destItems;
    setColumns(newColumns);

    setUnsavedChanges((prev) => ({
      ...prev,
      [draggableId]: destCol,
    }));
  };

  const handleDeploy = async () => {
    const changeCount = Object.keys(unsavedChanges).length;
    if (changeCount === 0) return;

    const toastId = toast.loading(`Deploying ${changeCount} configuration changes...`);
    const updates = Object.entries(unsavedChanges).map(([id, status]) => ({ id, status }));

    const res = await updateBulkSubtaskStatus(projectId, taskId, updates);

    if (res.success) {
      toast.success(res.message, { id: toastId });
      setUnsavedChanges({});
    } else {
      toast.error(res.message, { id: toastId });
    }
  };

  const pendingMovesCount = Object.keys(unsavedChanges).length;

  return (
    <div className="relative pb-20">

      <div className="flex justify-end mb-6">
        <button
          onClick={() => startTransition(() => router.refresh())}
          disabled={isPending || pendingMovesCount > 0}
          className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors disabled:opacity-50"
          title="Sync with Server"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-3.5 h-3.5 ${isPending ? 'animate-spin text-red-500' : ''}`}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          {isPending ? "Syncing..." : "Sync Data"}
        </button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {COLUMNS.map((columnId) => (
            <div key={columnId} className="bg-black/40 backdrop-blur-md border border-white/5 rounded-3xl p-5 flex flex-col h-[600px] shadow-xl">

              <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-white/60">
                  {formatEnum(columnId)}
                </h3>
                <span className="text-[10px] bg-white/10 px-2.5 py-0.5 rounded-full text-white font-mono shadow-[0_0_10px_rgba(255,255,255,0.05)]">
                  {columns[columnId]?.length || 0}
                </span>
              </div>

              <Droppable droppableId={columnId}>
                {(provided, snapshot) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className={`flex-1 overflow-y-auto space-y-4 transition-colors p-1 ${snapshot.isDraggingOver ? "bg-white/5 rounded-2xl ring-1 ring-white/10" : ""}`}
                  >
                    {columns[columnId]?.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`bg-[#131313]/90 border p-5 rounded-2xl shadow-lg transition-all group ${snapshot.isDragging
                              ? "border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)] scale-105 rotate-1 z-50 backdrop-blur-xl"
                              : "border-white/10 hover:border-white/30"
                              } ${unsavedChanges[task.id] ? "border-l-4 border-l-red-500" : ""}`}
                          >
                            <p className="text-xs font-black uppercase tracking-wide text-white mb-4 leading-tight">
                              {task.name}
                            </p>

                            <div className="flex justify-between items-end">
                              <span className="text-[9px] bg-black/40 border border-white/10 text-white/60 font-black uppercase tracking-widest px-2 py-1 rounded-xl">
                                {task.assignedTo?.name || "UNASSIGNED"}
                              </span>

                              {unsavedChanges[task.id] && (
                                <span className="text-[10px] text-red-500 animate-pulse drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]" title="Unsaved Move">⚠️</span>
                              )}
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

            </div>
          ))}
        </div>
      </DragDropContext>

      {pendingMovesCount > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-[#131313]/90 backdrop-blur-xl border border-red-500 px-6 py-4 rounded-full shadow-[0_0_30px_rgba(239,68,68,0.2)] flex items-center gap-6 animate-fade-in z-50">
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 relative justify-center items-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <span className="text-[10px] text-white font-black uppercase tracking-widest">
              {pendingMovesCount} Unsaved Configuration{pendingMovesCount > 1 ? "s" : ""}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={resetBoard}
              className="text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors"
            >
              Discard
            </button>
            <button
              onClick={handleDeploy}
              className="bg-gradient-to-r from-red-600 to-rose-600 text-white text-[9px] font-black uppercase tracking-widest px-5 py-2.5 rounded-full hover:from-red-500 hover:to-rose-500 transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)] hover:shadow-[0_0_20px_rgba(239,68,68,0.5)]"
            >
              Deploy Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}