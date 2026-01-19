// src/app/components/AuthForm.tsx
// This component handles the UI fields for both login and signup.

'use client';

import React from 'react';

interface AuthFormProps {
  isSignUp?: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export default function AuthForm({ isSignUp = false, onSubmit }: AuthFormProps) {
  // Centralized Tailwind classes for consistency
  const inputClasses = `
    w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 
    text-sm text-white placeholder:text-zGrey-3 outline-none 
    transition-all focus:border-primaryRed focus:bg-white/10
  `;

  const labelClasses = "block text-[10px] font-black uppercase tracking-[0.2em] text-zGrey-3 mb-2 ml-1";

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <h2 className="text-xl font-black uppercase tracking-widest text-white text-center mb-8">
        {isSignUp ? 'Initialize Profile' : 'Identity Verification'}
      </h2>

      {/* Name Field (only for sign up) */}
      {isSignUp && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <label htmlFor="name" className={labelClasses}>
            Legal Name
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            placeholder="ENTER FULL NAME"
            className={inputClasses}
          />
        </div>
      )}

      {/* Email Field */}
      <div>
        <label htmlFor="email" className={labelClasses}>
          Authentication ID
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          placeholder="ENTER REGISTERED EMAIL"
          className={inputClasses}
        />
      </div>

      {/* Password Field */}
      <div>
        <label htmlFor="password" className={labelClasses}>
          Access Password
        </label>
        <input
          type="password"
          id="password"
          name="password"
          required
          placeholder="Enter Secure Password"
          className={inputClasses}
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        className="
          w-full mt-6 bg-primaryRed text-white py-4 rounded-xl 
          text-[11px] font-black uppercase tracking-[0.3em] 
          transition-all hover:bg-red-700 hover:shadow-[0_0_20px_rgba(225,29,72,0.4)]
          active:scale-[0.98]
        "
      >
        {isSignUp ? 'Generate Account' : 'Authorize Entry'}
      </button>
    </form>
  );
}