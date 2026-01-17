// src/app/dashboard/admin/users/new/page.tsx
"use client";

import { useActionState } from "react";
import { createUser } from "@/actions/admin/user.actions";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { useEffect, useRef, useState } from "react"; // Import necessary hooks

const initialState = {
  message: "",
  isSuccess: false, // Server Action returns this flag
};

// --- CLIENT COMPONENT FOR DISMISSIBLE MESSAGE ---
function SuccessMessage({
  message,
  clearForm,
}: {
  message: string;
  clearForm: () => void;
}) {
  const [isVisible, setIsVisible] = useState(true);

  const handleDismiss = () => {
    setIsVisible(false);
    // We clear the form *only* on success, which the parent handles
  };
  // After 5 seconds, automatically dismiss the message
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isVisible) {
        handleDismiss();
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [isVisible]);


  if (!isVisible || !message) return null;

  return (
    <div className="mb-6 p-3 rounded-md border border-green-200 bg-green-100 text-green-700 flex justify-between items-center">
      <p className="font-semibold">{message}</p>

      {/* The dismiss button (Cross symbol) */}
      <button
        onClick={handleDismiss}
        className="ml-4 p-1 rounded-full hover:bg-green-200 transition"
        aria-label="Dismiss notification"
      >
        <svg
          className="w-4 h-4"
          fill="currentColor"
          viewBox="0 0 20 20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
}

// --- MAIN PAGE COMPONENT ---
export default function NewUserPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, dispatch] = useActionState(createUser, initialState);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswordError, setShowPasswordError] = useState(false);

  const passwordsMismatch =
    password.length > 0 &&
    confirmPassword.length > 0 &&
    password !== confirmPassword;


  // Logic to show a popup and clear the form on success
  useEffect(() => {
    if (state.isSuccess) {
      // Clear the form fields immediately on success
      formRef.current?.reset();
    }
    // We intentionally ignore state.message here and let the SuccessMessage component handle display
  }, [state.isSuccess]);

  return (
    <div className="p-8 flex flex-col justify-center items-center">
      <div className="flex justify-between items-center mb-6 w-full">
        <h1 className="text-2xl font-bold tracking-wide">
          Add New System User
        </h1>

        <Link
          href="/dashboard/admin/users"
          className="text-blue-200 hover:underline"
        >
          ← Back to List
        </Link>
      </div>

      {/* 1. Display success message using the new component */}
      {state.isSuccess && state.message && (
        <SuccessMessage
          message={state.message}
          clearForm={() => formRef.current?.reset()}
        />
      )}

      {/* 2. Display error message */}
      {!state.isSuccess && state.message && (
        <p className="mb-4 p-3 rounded bg-red-100 text-red-700">
          {state.message}
        </p>
      )}

      {/* The form uses the ref */}
      <form
        ref={formRef}
        action={dispatch}
        onSubmit={(e) => {
          if (password !== confirmPassword) {
            e.preventDefault();
            setShowPasswordError(true);
          }
        }}
        className="space-y-4 max-w-lg bg-zGrey-1 p-6 rounded-lg shadow w-1/2"
      >
        {/* Name Field */}
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-white"
          >
            Full Name
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            className="mt-1 block w-full px-3 py-2 border border-zGrey-3 rounded-md shadow-sm text-white"
          />
        </div>

        {/* Email Field */}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-white"
          >
            Email (Login ID)
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            className="mt-1 block w-full px-3 py-2 border border-zGrey-3 rounded-md shadow-sm text-white"
          />
        </div>

        {/* Role Dropdown */}
        <div>
          <label
            htmlFor="role"
            className="block text-sm font-medium text-white"
          >
            User Role
          </label>
          <select
            id="role"
            name="role"
            required
            defaultValue={UserRole.EMPLOYEE}
            className="mt-1 block w-full px-3 py-2 border border-zGrey-3 rounded-md shadow-sm text-white"
          >
            {Object.values(UserRole).map((role) => (
              <option className="bg-zGrey-2" key={role} value={role}>
                {role.charAt(0) + role.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>

        {/* Password Field */}
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-white">
            Password
          </label>
          <input
            type="password"
            id="password"
            name="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`mt-1 block w-full px-3 py-2 rounded-md shadow-sm text-white
      ${showPasswordError && passwordsMismatch
                ? "border border-red-500"
                : "border border-zGrey-3"}
    `}
          />
        </div>

        {/* Confirm Password Field */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-white"
          >
            Confirm Password
          </label>
          <input
            type="password"
            id="confirmPassword"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onBlur={() => {
              if (password && confirmPassword && password !== confirmPassword) {
                setShowPasswordError(true);
              }
            }}
            className={`mt-1 block w-full px-3 py-2 rounded-md shadow-sm text-white
      ${showPasswordError && passwordsMismatch
                ? "border border-red-500"
                : "border border-zGrey-3"}
    `}
          />

          {showPasswordError && passwordsMismatch && (
            <p className="mt-1 text-sm text-red-500">
              Passwords do not match
            </p>
          )}
        </div>

        <button
          type="submit"
          className="w-full bg-red-800 font-semibold text-lg text-white py-2 px-4 rounded-md
             hover:bg-red-700 hover:scale-[1.02]
             transition duration-150"
        >
          Create User
        </button>

      </form>
    </div>
  );
}
