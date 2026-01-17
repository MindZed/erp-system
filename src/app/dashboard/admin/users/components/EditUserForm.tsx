// mindzed/erp-system/erp/src/app/dashboard/admin/users/components/EditUserForm.tsx

"use client";

import { useActionState } from "react";
import { UserRole } from "@prisma/client";
// Import the update action from the actions file
import { updateUser } from "@/actions/admin/user.actions";


// Define the shape of the user data passed from the Server Component
interface UserData {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
}

// FIX: Define the ActionState structure explicitly to match the action's contract
interface ActionState {
  message: string;
  isSuccess: boolean;
}

// FIX: Initialize state with the correct full structure
const initialState: ActionState = { 
  message: "",
  isSuccess: false,
};

interface EditUserFormProps {
  initialUser: UserData;
}

export default function EditUserForm({ initialUser }: EditUserFormProps) {

  // FIX: Cast updateUser to the expected (state, formData) => Promise<State> signature
  const [state, dispatch] = useActionState(
    updateUser as (prevState: ActionState, formData: FormData) => Promise<ActionState>, 
    initialState
  );

  return (
    <form
      action={dispatch}
      className="space-y-4 max-w-lg bg-zGrey-1 p-6 rounded-lg shadow w-1/2"
    >
      {/* Hidden Field for User ID - Essential for the Server Action to identify the user */}
      <input type="hidden" name="id" value={initialUser.id} />

      {/* Display Success/Error Message */}
      {state.message && (
        <p
          className={`mb-4 p-3 rounded ${
            // Use state.isSuccess flag to determine color
            state.isSuccess
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {state.message}
        </p>
      )}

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
          defaultValue={initialUser.name || ""}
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
          defaultValue={initialUser.email || ""}
          disabled
          className="mt-1 block w-full px-3 py-2 border border-zGrey-3 rounded-md shadow-sm text-gray-500 bg-gray-50"
        />
        {/* Pass the email value via a hidden field since the visible field is disabled */}
        <input type="hidden" name="email" value={initialUser.email || ""} />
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
          defaultValue={initialUser.role}
          className="mt-1 block w-full px-3 py-2 border border-zGrey-3 rounded-md shadow-sm text-white"
        >
          {Object.values(UserRole).map((role) => (
            <option className="bg-zGrey-2" key={role} value={role}>
              {role.charAt(0) + role.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      <p className="text-sm text-gray-500 pt-2 text-center">
        Note: Password reset must be done separately by {initialUser.name}.
      </p>

      <button
          type="submit"
          className="w-full bg-red-800 font-semibold text-lg text-white py-2 px-4 rounded-md
             hover:bg-red-700 hover:scale-[1.02]
             transition duration-150"
        >
          Save Changes
        </button>
    </form>
  );
}