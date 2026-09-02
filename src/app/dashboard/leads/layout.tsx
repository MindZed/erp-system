import { ReactNode } from "react";

export default function LeadsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col h-full bg-[#0a0a0a]">
      {children}
    </div>
  );
}
