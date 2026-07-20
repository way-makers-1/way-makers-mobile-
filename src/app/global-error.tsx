"use client";

/**
 * Global error boundary — catches errors that escape the root layout.
 *
 * Because the root layout (<html>/<body>) may itself be the source of the
 * error, Next.js does NOT wrap this component in the root layout. That means
 * we must re-declare the <html> and <body> tags here.
 *
 * https://nextjs.org/docs/app/api-reference/file-conventions/global-error
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
          <p className="text-7xl font-bold text-gray-300" aria-hidden="true">
            [!]
          </p>
          <h1 className="mt-4 text-2xl font-bold text-gray-700">
            An unexpected error occurred
          </h1>
          <p className="mt-2 text-gray-500">
            {error.message || "Something went wrong"}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
