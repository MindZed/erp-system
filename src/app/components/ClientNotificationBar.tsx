'use client';

import { useRouter, usePathname } from 'next/navigation';

// Define the required props structure
interface NotificationProps {
  status?: string;
  name?: string;
  message?: string;
  action?: string;
}

export default function ClientNotificationBar({
  status,
  name,
  message,
  action,
}: NotificationProps) {
  const router = useRouter();
  const pathname = usePathname();

  // ✅ Visibility is derived from props
  if (!status) return null;

  // Generate message content
  const generateContent = () => {
    const userName = name ? `'${decodeURIComponent(name)}'` : 'User';

    if (status === 'success') {
      if (action === 'deleted') {
        return `Success: User ${userName} has been permanently deleted.`;
      }
      if (action === 'updated') {
        return `Success: User ${userName} updated successfully.`;
      }
      if (action === 'created') {
        return `Success: New user ${userName} created successfully.`;
      }
    }

    if (status === 'error') {
      return message
        ? `Error: ${decodeURIComponent(message)}`
        : 'An error occurred.';
    }

    return 'Action status received.';
  };

  // Styling based on status
  const getStyles = () => {
    if (status === 'success') {
      return 'bg-green-100 text-green-700 border-green-200';
    }
    if (status === 'error') {
      return 'bg-red-100 text-red-700 border-red-200';
    }
    return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  // Dismiss = clear URL params (no local state)
  const dismissAlert = () => {
    router.replace(pathname, { scroll: false });
  };

  return (
    <div
      className={`mb-6 p-4 rounded-md border flex items-center justify-between ${getStyles()}`}
    >
      <p className="font-semibold">{generateContent()}</p>

      <button
        onClick={dismissAlert}
        className={`ml-4 p-1 rounded-full ${
          status === 'success'
            ? 'hover:bg-green-200'
            : 'hover:bg-red-200'
        } transition`}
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
