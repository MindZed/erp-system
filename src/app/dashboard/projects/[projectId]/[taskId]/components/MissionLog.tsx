// src/app/dashboard/projects/[projectId]/[taskId]/components/MissionLog.tsx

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
  isDeleted: boolean; // ✅ Added soft delete flag
}

interface MissionLogProps {
  taskId: string;
  projectId: string;
  currentUserId: string;
  currentUserRole: UserRole; // ✅ Need this to verify Admin permissions visually
  comments: CommentData[];
}

// ==========================================
// TACTICAL TRANSMIT CONTROL COMPONENT
// ==========================================
function TransmitControl() {
  const { pending } = useFormStatus();

  return (
    <>
      <input
        type="text"
        name="content"
        placeholder={pending ? "TRANSMITTING DATA..." : "ENTER TRANSMISSION..."}
        disabled={pending}
        className="flex-1 bg-zBlack border border-zGrey-2 rounded-xl pl-4 pr-12 py-3 text-white focus:border-primaryRed outline-none transition-all text-xs font-medium disabled:opacity-50 disabled:border-primaryRed/50 disabled:cursor-wait"
        autoComplete="off"
        required
      />
      <button
        type="submit"
        disabled={pending}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-zGrey-3 transition-colors group p-1 disabled:cursor-wait"
      >
        {pending ? (
          <span className="flex h-4 w-4 relative justify-center items-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primaryRed opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primaryRed"></span>
          </span>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 group-hover:text-primaryRed group-active:scale-90 transition-all -rotate-45">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
          </svg>
        )}
      </button>
    </>
  );
}
// ==========================================

export default function MissionLog({ 
  taskId, 
  projectId, 
  currentUserId,
  currentUserRole,
  comments: initialComments 
}: MissionLogProps) {
  const [state, dispatch] = useActionState(addComment, { message: "" });
  const [isOpen, setIsOpen] = useState(false); 
  const [list, setList] = useState(initialComments);
  
  const [isDeleting, setIsDeleting] = useState<string | null>(null); 
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // ✅ Admin Purge States
  const [isPurging, setIsPurging] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);

  const [unreadCount, setUnreadCount] = useState(0);
  const STORAGE_KEY = `mission_log_read_${taskId}`;

  const formRef = useRef<HTMLFormElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isAdmin = currentUserRole === UserRole.ADMIN;

  useEffect(() => {
    setList(initialComments);
  }, [initialComments]);

  // PUSHER SUBSCRIPTIONS
  useEffect(() => {
    const channel = pusherClient.subscribe(`task-${taskId}`);
    
    channel.bind('new-comment', (newComment: CommentData) => {
      setList((prev) => {
        if (prev.find(c => c.id === newComment.id)) return prev;
        return [...prev, newComment];
      });
    });

    // ✅ Listen for soft delete (flag update)
    channel.bind('delete-comment', (deletedId: string) => {
      setList((prev) => prev.map(c => c.id === deletedId ? { ...c, isDeleted: true } : c));
    });

    // ✅ Listen for hard purge
    channel.bind('purge-log', () => {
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
    // Only count unread messages that are NOT soft deleted
    const validMessages = list.filter(c => !c.isDeleted && c.authorId !== currentUserId);

    if (lastReadStr) {
      const lastReadTime = new Date(lastReadStr).getTime();
      const unread = validMessages.filter((c) => new Date(c.createdAt).getTime() > lastReadTime).length;
      setUnreadCount(unread);
    } else {
      setUnreadCount(validMessages.length);
    }
  }, [list, isOpen, currentUserId, STORAGE_KEY]);

  const handleDelete = async (commentId: string) => {
    setIsDeleting(commentId);
    setConfirmDeleteId(null); 
    
    // Optimistic soft delete
    setList((prev) => prev.map(c => c.id === commentId ? { ...c, isDeleted: true } : c));
    
    const res = await deleteComment(commentId, taskId, projectId);
    if (!res.success) {
      setList(initialComments); // Revert on fail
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
        className="w-full bg-zGrey-1 border border-zGrey-2 p-6 rounded-3xl shadow-xl flex items-center justify-center gap-3 hover:border-primaryRed hover:text-primaryRed transition-all text-white font-black uppercase tracking-widest text-sm group"
      >
        <div className="relative flex items-center justify-center">
          <span className="text-primaryRed text-xl group-hover:scale-110 transition-transform">💬</span>
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-3 bg-red-600 text-white text-[9px] font-black h-5 w-5 flex items-center justify-center rounded-full border-[2px] border-zGrey-1 animate-pulse shadow-lg shadow-red-900/50">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </div>
        Open Mission Log
      </button>
    );
  }

  // ✅ Filter out deleted messages for non-admins
  const visibleList = isAdmin ? list : list.filter(c => !c.isDeleted);

  return (
    <div className="bg-zGrey-1 border border-zGrey-2 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[600px] relative">
      
      {/* HEADER */}
      <div className="bg-zBlack/50 border-b border-zGrey-2 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="h-[2px] w-4 bg-primaryRed rounded-full"></span>
          <h2 className="text-[10px] text-zGrey-3 font-black uppercase tracking-[0.2em]">Mission Log</h2>
        </div>
        
        <div className="flex items-center gap-4">
          <span className="text-[9px] text-zGrey-3 font-mono">{visibleList.length} Transmissions</span>
          <button 
            type="button" 
            onClick={() => setIsOpen(false)} 
            className="text-zGrey-3 hover:text-primaryRed transition-colors"
            title="Close Log"
          >
            ✖
          </button>
        </div>
      </div>

      {/* ✅ ADMIN PURGE BANNER */}
      {isAdmin && (
        <div className="bg-red-900/10 border-b border-red-500/20 px-4 py-2 flex items-center justify-between">
          <span className="text-[9px] text-red-400 font-bold uppercase tracking-widest">Admin Override</span>
          {confirmPurge ? (
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-red-500 font-bold">WIPE DATABASE?</span>
              <button onClick={handlePurge} disabled={isPurging} className="text-[9px] text-white bg-red-600 px-2 py-0.5 rounded hover:bg-red-500 disabled:opacity-50 font-black">
                {isPurging ? 'WIPING...' : 'YES'}
              </button>
              <button onClick={() => setConfirmPurge(false)} className="text-[9px] text-zGrey-3 hover:text-white font-black">NO</button>
            </div>
          ) : (
            <button onClick={() => setConfirmPurge(true)} className="text-[9px] text-red-500 border border-red-500/30 px-2 py-0.5 rounded hover:bg-red-600 hover:text-white transition-colors font-black uppercase tracking-widest">
              Purge Log
            </button>
          )}
        </div>
      )}

      {/* CHAT FEED */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-zGrey-1/30 scroll-smooth">
        {visibleList.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest text-center">
              No transmissions yet.<br/>Begin communication below.
            </p>
          </div>
        ) : (
          visibleList.map((comment) => {
            const isMe = comment.authorId === currentUserId;
            const isRedacted = comment.isDeleted;
            
            return (
              <div key={comment.id} className={`flex flex-col group ${isMe ? "items-end" : "items-start"} ${isRedacted ? "opacity-60 grayscale" : ""}`}>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className={`text-[10px] font-black uppercase tracking-widest ${isMe ? "text-primaryRed" : "text-white"}`}>
                    {isMe ? "You" : comment.author.name}
                  </span>
                  {!isMe && (
                    <span className="text-[8px] font-bold text-zGrey-3 uppercase tracking-widest bg-zBlack px-1.5 py-0.5 rounded border border-zGrey-2">
                      {comment.author.role}
                    </span>
                  )}
                  {/* ✅ REDACTED BADGE (Only admins see this since others have it filtered out) */}
                  {isRedacted && (
                    <span className="text-[8px] font-black text-red-500 bg-red-900/30 border border-red-500/30 px-1.5 py-0.5 rounded uppercase tracking-widest ml-2">
                      [REDACTED]
                    </span>
                  )}
                </div>
                
                <div className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm font-medium shadow-md ${isMe ? "bg-primaryRed text-white rounded-tr-none" : "bg-zBlack border border-zGrey-2 text-gray-300 rounded-tl-none"} ${isRedacted ? "line-through text-opacity-70" : ""}`}>
                  {comment.content}
                </div>
                
                <div className={`flex items-center gap-2 mt-1 min-h-[20px] ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                  
                  {confirmDeleteId === comment.id && !isRedacted ? (
                    <div className="flex items-center gap-2 bg-red-900/20 px-2 py-0.5 rounded border border-red-500/50 animate-fade-in">
                      <span className="text-[9px] text-red-500 font-bold uppercase tracking-widest">Confirm Recall?</span>
                      <button
                        onClick={() => handleDelete(comment.id)}
                        className="text-[9px] font-black text-white hover:text-red-400 px-1 transition-colors"
                      >
                        YES
                      </button>
                      <span className="text-zGrey-3 text-[8px]">|</span>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[9px] font-black text-zGrey-3 hover:text-white px-1 transition-colors"
                      >
                        NO
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-[9px] text-zGrey-3 font-mono opacity-70">
                        {new Date(comment.createdAt).toLocaleString("en-GB", { hour: '2-digit', minute:'2-digit', day: '2-digit', month: 'short' })}
                      </span>
                      
                      {isMe && !isRedacted && (
                        <button
                          onClick={() => setConfirmDeleteId(comment.id)} 
                          disabled={isDeleting === comment.id}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-zGrey-3 hover:text-primaryRed disabled:opacity-50"
                          title="Recall Transmission"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                          </svg>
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

      {/* INPUT AREA */}
      <div className="bg-zBlack/50 border-t border-zGrey-2 p-4">
        {state.message && state.message.startsWith("Error") && (
          <p className="text-[10px] text-red-500 font-bold uppercase tracking-widest mb-2 px-2">{state.message}</p>
        )}
        <form ref={formRef} action={dispatch} className="flex gap-3 relative">
          <input type="hidden" name="taskId" value={taskId} />
          <input type="hidden" name="projectId" value={projectId} />
          <TransmitControl />
        </form>
      </div>
    </div>
  );
}