// src/app/(auth)/register/page.tsx


export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-zBlack text-white">
      <p className="text-sm text-zGrey-3">
        Registration is currently disabled.
      </p>
    </div>
  );
}



// "use client";

// import { useState } from "react";
// import Link from "next/link";
// import AuthForm from "@/app/components/AuthForm";
// import { RiInformationLine } from "@/app/components/Svgs/svgs";

// export default function RegisterPage() {
//   const [message, setMessage] = useState("");
//   const [isError, setIsError] = useState(false);

//   async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
//     e.preventDefault();
//     setIsError(false);
//     setMessage("");

//     const formData = new FormData(e.currentTarget);

//     const res = await fetch("/api/register", {
//       method: "POST",
//       body: formData,
//     });

//     const data = await res.json();
    
//     if (!res.ok) {
//       setIsError(true);
//       setMessage(data.message || "Access request denied.");
//     } else {
//       setIsError(false);
//       setMessage("Account initialized. Redirecting to login...");
//       // Optional: router.push('/login') after a delay
//     }
//   }

//   return (
//     <div className="relative flex min-h-screen items-center justify-center bg-zBlack px-4 overflow-hidden">
//       {/* Background Decorative Elements - Matching Login */}
//       <div className="absolute top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-primaryRed/5 blur-[120px]"></div>
//       <div className="absolute bottom-[-10%] right-[-10%] h-[40%] w-[40%] rounded-full bg-blue-500/5 blur-[120px]"></div>

//       <div className="z-10 w-full max-w-md">
//         {/* Brand Header */}
//         <div className="mb-10 text-center">
//           <h2 className="text-4xl font-black tracking-wide text-white">
//             Mind<span className="text-primaryRed">Zed</span>
//           </h2>
//           <div className="mt-2 flex items-center justify-center gap-2 text-[9px] font-black uppercase tracking-[0.4em] text-zGrey-3">
//             <span className="h-[1px] w-8 bg-zGrey-2"></span>
//             Personnel Registration
//             <span className="h-[1px] w-8 bg-zGrey-2"></span>
//           </div>
//         </div>

//         {/* Form Container */}
//         <div className="rounded-[2.5rem] border border-white/10 bg-white/[0.02] p-8 backdrop-blur-xl shadow-2xl">
//           <AuthForm isSignUp={true} onSubmit={handleRegister} />

//           {message && (
//             <div className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-[10px] font-bold uppercase italic ${
//               isError 
//               ? "border-primaryRed/20 bg-primaryRed/10 text-primaryRed" 
//               : "border-green-500/20 bg-green-500/10 text-green-400"
//             }`}>
//               <RiInformationLine width={16} height={16} />
//               {message}
//             </div>
//           )}

//           { /* Action Links */ }
//           <div className="mt-8 text-center">
//             <p className="text-[9px] font-black uppercase tracking-widest text-zGrey-3">
//               Already have clearance?{" "}
//               <Link href="/login" className="text-primaryRed hover:underline ml-1">
//                 Authorize Entry
//               </Link>
//             </p>
//           </div>
//         </div>

//         {/* Footer info */}
//         <p className="mt-10 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-zGrey-3 opacity-50">
//           Secured Tactical Environment &copy; 2026 MindZed Systems
//         </p>
//       </div>
//     </div>
//   );
// }
