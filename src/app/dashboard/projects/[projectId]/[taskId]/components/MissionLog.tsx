"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { addComment, deleteComment, purgeMissionLog } from "@/actions/project/comment.actions";
import { pusherClient } from "@/lib/pusher";
import { UserRole } from "@prisma/client";

interface CommentData {
  id: string;
  content: string;
  createdAt: Date;
  author: { name: string | null; role: string };
  authorId: string;
  isDeleted: boolean;
}

interface MissionLogProps {
  taskId: string;
  projectId: string;
  currentUserId: string;
  currentUserRole: UserRole;
  comments: CommentData[];
}

function TransmitControl() {
  const { pending } = useFormStatus();

  return (
    <>
      <input
        type="text"
        name="content"
        placeholder={pending ? "Posting note..." : "Write a note or comment for this deliverable..."}
        disabled={pending}
        className="flex-1 bg-surface-panel border border-border-subtle rounded-xl pl-4 pr-12 py-3 text-text-primary font-medium focus:border-border-accent focus:bg-surface-elevated outline-none transition-all text-xs disabled:opacity-50 placeholder:text-text-muted"
        autoComplete="off"
        required
      />
      <button
        type="submit"
        disabled={pending}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted transition-all p-1.5 hover:text-action-red rounded-lg disabled:cursor-wait"
      >
        {pending ? (
          <span className="flex h-4 w-4 relative justify-center items-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-action-red opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-action-red" />
          </span>
        ) : (
          <span className="material-symbols-outlined text-[18px]">send</span>
        )}
      </button>
    </>
  );
}

export default function MissionLog({
  taskId,
  projectId,
  currentUserId,
  currentUserRole,
  comments: initialComments,
}: MissionLogProps) {
  const [state, dispatch] = useActionState(addComment, { message: "" });
  const [isOpen, setIsOpen] = useState(false);
  const [list, setList] = useState(initialComments);

  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [isPurging, setIsPurging] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);

  const [unreadCount, setUnreadCount] = useState(0);
  const STORAGE_KEY = `task_log_read_${taskId}`;

  const formRef = useRef<HTMLFormElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isAdmin = currentUserRole === UserRole.ADMIN;

  useEffect(() => {
    setList(initialComments);
  }, [initialComments]);

  useEffect(() => {
    const channel = pusherClient.subscribe(`task-${taskId}`);

    channel.bind("new-comment", (newComment: CommentData) => {
      setList((prev) => {
        if (prev.find((c) => c.id === newComment.id)) return prev;
        return [...prev, newComment];
      });
    });

    channel.bind("delete-comment", (deletedId: string) => {
      setList((prev) =>
        prev.map((c) => (c.id === deletedId ? { ...c, isDeleted: true } : c))
      );
    });

    channel.bind("purge-log", () => {
      setList([]);
    });

    return () => {
      pusherClient.unsubscribe(`task-${taskId}`);
    };
  }, [taskId]);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [list, isOpen]);

  useEffect(() => {
    if (state.message === "Success" && formRef.current) {
      formRef.current.reset();
    }
  }, [state.message]);

  useEffect(() => {
    if (isOpen) {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
      setUnreadCount(0);
      return;
    }

    const lastReadStr = localStorage.getItem(STORAGE_KEY);
    const validMessages = list.filter((c) => !c.isDeleted && c.authorId !== currentUserId);

    if (lastReadStr) {
      const lastReadTime = new Date(lastReadStr).getTime();
      const unread = validMessages.filter(
        (c) => new Date(c.createdAt).getTime() > lastReadTime
      ).length;
      setUnreadCount(unread);
    } else {
      setUnreadCount(validMessages.length);
    }
  }, [list, isOpen, currentUserId, STORAGE_KEY]);

  const handleDelete = async (commentId: string) => {
    setIsDeleting(commentId);
    setConfirmDeleteId(null);

    setList((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, isDeleted: true } : c))
    );

    const res = await deleteComment(commentId, taskId, projectId);
    if (!res.success) {
      setList(initialComments);
    }
    setIsDeleting(null);
  };

  const handlePurge = async () => {
    setIsPurging(true);
    const res = await purgeMissionLog(taskId, projectId);
    if (res.success) {
      setList([]);
      setConfirmPurge(false);
    }
    setIsPurging(false);
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full bg-surface-card border border-border-subtle p-4 rounded-xl shadow-sm flex items-center justify-between hover:border-border-accent hover:bg-surface-elevated transition-all text-text-primary text-xs font-medium group"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-surface-elevated border border-border-subtle flex items-center justify-center text-text-secondary group-hover:text-action-red transition-colors">
            <span className="material-symbols-outlined text-[18px]">chat</span>
          </div>
          <div className="flex flex-col text-left">
            <span className="font-semibold text-text-primary">Task Discussion &amp; Activity Log</span>
            <span className="text-[11px] text-text-muted">
              {list.filter((c) => !c.isDeleted).length} notes recorded
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <span className="bg-action-red text-text-primary text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
              {unreadCount} new
            </span>
          )}
          <span className="material-symbols-outlined text-[18px] text-text-muted group-hover:text-text-primary">
            expand_more
          </span>
        </div>
      </button>
    );
  }

  const visibleList = isAdmin ? list : list.filter((c) => !c.isDeleted);

  return (
    <div className="bg-surface-card border border-border-subtle rounded-xl shadow-xl overflow-hidden flex flex-col h-[560px] relative transition-all">
      <div className="bg-surface-panel border-b border-border-subtle p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-primary-container" />
          <h2 className="font-headline-sm text-xs font-semibold text-text-primary">
            Task Discussion &amp; Activity Log
          </h2>
          <span className="font-data-mono text-[10px] text-text-muted px-2 py-0.5 rounded bg-surface-elevated border border-border-subtle">
            {visibleList.length} Notes
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-text-muted hover:text-text-primary p-1 rounded hover:bg-surface-elevated transition-colors"
          title="Minimize Log"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {isAdmin && (
        <div className="bg-surface-panel/80 border-b border-border-subtle px-4 py-2 flex items-center justify-between text-xs">
          <span className="text-[11px] text-text-muted font-medium">Administrator Controls</span>
          {confirmPurge ? (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-action-red font-medium">Clear all notes?</span>
              <button
                type="button"
                onClick={handlePurge}
                disabled={isPurging}
                className="text-[10px] text-text-primary bg-action-red px-2.5 py-0.5 rounded font-semibold disabled:opacity-50"
              >
                {isPurging ? "Clearing..." : "Confirm"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmPurge(false)}
                className="text-[10px] text-text-muted hover:text-text-primary px-1.5"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmPurge(true)}
              className="text-[11px] text-text-muted hover:text-action-red transition-colors"
            >
              Clear Log History
            </button>
          )}
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 scroll-smooth">
        {visibleList.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6">
            <span className="material-symbols-outlined text-[32px] text-text-muted mb-2">forum</span>
            <p className="text-xs font-medium text-text-primary">No notes yet</p>
            <p className="text-[11px] text-text-muted mt-0.5">
              Leave instructions, updates, or links for this deliverable below.
            </p>
          </div>
        ) : (
          visibleList.map((comment) => {
            const isMe = comment.authorId === currentUserId;
            const isRedacted = comment.isDeleted;

            return (
              <div
                key={comment.id}
                className={`flex flex-col group ${isMe ? "items-end" : "items-start"} ${
                  isRedacted ? "opacity-50" : ""
                }`}
              >
                <div className="flex items-baseline gap-2 mb-1">
                  <span
                    className={`text-xs font-medium ${
                      isMe ? "text-action-red" : "text-text-primary"
                    }`}
                  >
                    {isMe ? "You" : comment.author.name}
                  </span>
                  {!isMe && (
                    <span className="text-[10px] font-mono text-text-muted px-1.5 py-0.2 rounded bg-surface-panel border border-border-subtle">
                      {comment.author.role}
                    </span>
                  )}
                  {isRedacted && (
                    <span className="text-[10px] text-text-muted italic">[Deleted Note]</span>
                  )}
                </div>

                <div
                  className={`px-3.5 py-2.5 rounded-xl max-w-[85%] text-xs font-normal leading-relaxed ${
                    isMe
                      ? "bg-primary-container/20 border border-border-accent text-text-primary rounded-tr-sm"
                      : "bg-surface-panel border border-border-subtle text-text-secondary rounded-tl-sm"
                  } ${isRedacted ? "line-through" : ""}`}
                >
                  {comment.content}
                </div>

                <div
                  className={`flex items-center gap-2 mt-1 ${
                    isMe ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {confirmDeleteId === comment.id && !isRedacted ? (
                    <div className="flex items-center gap-2 bg-surface-elevated px-2 py-0.5 rounded-md border border-border-subtle">
                      <span className="text-[10px] text-action-red">Delete?</span>
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        className="text-[10px] font-semibold text-text-primary hover:text-action-red"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[10px] text-text-muted hover:text-text-primary"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-[10px] font-data-mono text-text-muted">
                        {new Date(comment.createdAt).toLocaleString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>

                      {isMe && !isRedacted && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(comment.id)}
                          disabled={isDeleting === comment.id}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-text-muted hover:text-action-red"
                          title="Delete note"
                        >
                          <span className="material-symbols-outlined text-[13px]">delete</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="bg-surface-panel border-t border-border-subtle p-3.5">
        {state.message && state.message.startsWith("Error") && (
          <p className="text-xs text-status-danger mb-2 px-1">{state.message}</p>
        )}
        <form ref={formRef} action={dispatch} className="flex gap-2 relative">
          <input type="hidden" name="taskId" value={taskId} />
          <input type="hidden" name="projectId" value={projectId} />
          <TransmitControl />
        </form>
      </div>
    </div>
  );
}
