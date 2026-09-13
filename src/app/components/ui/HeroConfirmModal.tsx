"use client";

import React from "react";
import { Modal } from "@heroui/react";

export interface HeroConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  description?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
  isLoading?: boolean;
  children?: React.ReactNode;
}

export default function HeroConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  description = "Are you sure you want to proceed with this action?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  isDanger = true,
  isLoading = false,
  children,
}: HeroConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <Modal>
      <Modal.Backdrop
        isOpen={isOpen}
        onOpenChange={(open) => {
          if (!open && !isLoading) onClose();
        }}
        variant="blur"
        className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      >
        <Modal.Container placement="center" size="sm" className="w-full max-w-md mx-auto">
          <Modal.Dialog className="bg-[#141414] border border-white/10 rounded-[2rem] p-6 shadow-[0_25px_60px_rgba(0,0,0,0.9)] text-white outline-none relative overflow-hidden">
            {/* Top red glow accent line if danger */}
            {isDanger && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent" />
            )}

            <Modal.Header className="flex items-start gap-4 mb-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  isDanger
                    ? "bg-red-500/10 text-red-500 border border-red-500/20 shadow-[0_0_20px_rgba(239,68,68,0.2)]"
                    : "bg-white/10 text-white border border-white/20"
                }`}
              >
                {isDanger ? (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                    />
                  </svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
                    />
                  </svg>
                )}
              </div>
              <div className="flex flex-col">
                <Modal.Heading className="text-base font-black uppercase tracking-wider text-white">
                  {title}
                </Modal.Heading>
                <div className="text-xs text-white/60 mt-1 leading-relaxed">
                  {description}
                </div>
              </div>
            </Modal.Header>

            {children && <Modal.Body className="my-4">{children}</Modal.Body>}

            <Modal.Footer className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
              <button
                type="button"
                disabled={isLoading}
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white/60 hover:text-white hover:bg-white/10 transition-colors border border-transparent disabled:opacity-50 cursor-pointer"
              >
                {cancelText}
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={onConfirm}
                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white transition-all shadow-lg cursor-pointer disabled:opacity-50 flex items-center gap-2 ${
                  isDanger
                    ? "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:shadow-[0_0_30px_rgba(239,68,68,0.5)]"
                    : "bg-white/10 hover:bg-white/20 border border-white/20"
                }`}
              >
                {isLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  confirmText
                )}
              </button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
