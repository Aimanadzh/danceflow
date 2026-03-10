import Link from "next/link";
import Nav from "@/components/Nav";

export default function Home() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-5xl mx-auto px-4 pt-36 pb-24 text-center">
        <div className="animate-fade-up">
          <p className="text-xs font-semibold tracking-widest uppercase text-purple-400 mb-4">
            Your dance platform
          </p>
          <h1 className="text-6xl font-bold mb-5">
            <span className="neon-text">DanceFlow</span>
          </h1>
          <p className="text-lg text-gray-400 mb-12 max-w-lg mx-auto leading-relaxed">
            Find dance competitions and book rehearsal studios — all in one place.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/competitions" className="neon-btn px-7 py-3 text-sm">
              Browse Competitions
            </Link>
            <Link href="/studios" className="ghost-btn px-7 py-3 text-sm">
              Browse Studios
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
