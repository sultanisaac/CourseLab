"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="flex min-h-screen items-center justify-center bg-white px-4 font-sans text-[#333333]">
        <div role="alert" className="max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-bold text-[#003A84]">CourseLab</h1>
          <p className="text-sm">
            Terjadi kendala tak terduga saat memuat aplikasi. Silakan muat ulang halaman.
          </p>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-lg bg-[#003A84] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Muat Ulang / Reload
          </button>
        </div>
      </body>
    </html>
  );
}
