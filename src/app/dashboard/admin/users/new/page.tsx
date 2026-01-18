"use client";

import { useActionState } from "react";
import { createUser } from "@/actions/admin/user.actions";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { useRef, useState } from "react";

const initialState = {
  message: "",
  isSuccess: false,
};

// --- SUCCESS MESSAGE (NO STATE, NO EFFECT) ---
function SuccessMessage({ message }: { message: string }) {
  return (
    <div className="mb-6 p-4 rounded-md border border-green-200 bg-green-100 text-green-700 flex justify-between items-center w-1/2">
      <p className="font-semibold">{message.split(" (ID:")[0]}</p>

      <Link
        href="/dashboard/admin/users"
        className="ml-4 text-sm underline hover:text-green-900"
      >
        View users
      </Link>
    </div>
  );
}

// --- MAIN PAGE ---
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

  return (
    <div className="p-8 flex flex-col justify-center items-center">
      {/* Header */}
      <div className="flex justify-between items-center mb-8 w-full">
        <h1 className="text-2xl font-bold tracking-wide">
          Add New System User
        </h1>

        <Link
          href="/dashboard/admin/users"
          className="text-red-600 hover:underline"
        >
          ← Back to List
        </Link>
      </div>

      {/* ✅ Success message (remounts every time via key) */}
      {state.isSuccess && state.message && (
        <SuccessMessage key={state.message} message={state.message} />
      )}

      {/* Error message */}
      {!state.isSuccess && state.message && (
        <p className="mb-4 p-4 rounded bg-red-100 text-red-700 w-1/2">
          {state.message}
        </p>
      )}

      <form
        ref={formRef}
        action={dispatch}
        onSubmit={(e) => {
          if (password !== confirmPassword) {
            e.preventDefault();
            setShowPasswordError(true);
            return;
          }

          // ✅ Reset local state on valid submit
          setPassword("");
          setConfirmPassword("");
          setShowPasswordError(false);
        }}
        className="space-y-6 max-w-lg bg-zGrey-1 p-8 rounded-lg shadow w-1/2"
      >
        {/* Full Name */}
        <div>
          <label className="block text-sm font-medium text-white">
            Full Name
          </label>
          <input
            type="text"
            name="name"
            required
            className="mt-2 block w-full px-3 py-2 border border-zGrey-3 rounded-md text-white bg-transparent"
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-white">
            Email (Login ID)
          </label>
          <input
            type="email"
            name="email"
            required
            className="mt-2 block w-full px-3 py-2 border border-zGrey-3 rounded-md text-white bg-transparent"
          />
        </div>

        {/* Role */}
        <div>
          <label className="block text-sm font-medium text-white">
            User Role
          </label>
          <select
            name="role"
            defaultValue={UserRole.EMPLOYEE}
            className="mt-2 block w-full px-3 py-2 border border-zGrey-3 rounded-md text-white bg-zGrey-1"
          >
            {Object.values(UserRole).map((role) => (
              <option key={role} value={role} className="bg-zGrey-2">
                {role.charAt(0) + role.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>

        {/* Password */}
        <div>
          <label className="block text-sm font-medium text-white">
            Password
          </label>
          <input
            type="password"
            name="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`mt-2 block w-full px-3 py-2 rounded-md text-white bg-transparent
              ${
                showPasswordError && passwordsMismatch
                  ? "border border-red-500"
                  : "border border-zGrey-3"
              }`}
          />
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-sm font-medium text-white">
            Confirm Password
          </label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onBlur={() => {
              if (password && confirmPassword && password !== confirmPassword) {
                setShowPasswordError(true);
              }
            }}
            className={`mt-2 block w-full px-3 py-2 rounded-md text-white bg-transparent
              ${
                showPasswordError && passwordsMismatch
                  ? "border border-red-500"
                  : "border border-zGrey-3"
              }`}
          />

          {showPasswordError && passwordsMismatch && (
            <p className="mt-1 text-sm text-red-500">
              Passwords do not match
            </p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="w-full bg-red-800 font-semibold text-lg text-white py-2 px-4 rounded-md
            hover:bg-red-700 hover:scale-[1.02] transition"
        >
          Create User
        </button>
      </form>
    </div>
  );
}
