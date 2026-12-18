import Link from "next/link";

export default function PodNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <p className="font-display text-xs tracking-[0.32em] text-dim">NOT FOUND</p>
      <h1 className="mt-4 font-serif text-4xl font-medium">No episode here.</h1>
      <Link href="/episodes" className="mt-8 inline-flex min-h-11 items-center rounded-full border border-moon/40 px-6 font-display text-xs tracking-[0.24em] hover:bg-moon hover:text-night">
        ALL EPISODES
      </Link>
    </main>
  );
}
