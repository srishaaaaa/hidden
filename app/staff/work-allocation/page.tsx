import WorkAllocation from "@/app/components/WorkAllocation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Staff Work Allocation • Hidden Label",
  description: "Staff Task Tracker and Unit Progress Management",
};

export default function StaffWorkAllocationPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Top Header */}
      <header className="bg-[#111111] text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="Hidden Label"
            className="w-11 h-11 rounded-xl bg-[#FAFAF7] object-contain p-1 flex-shrink-0 ring-2 ring-white/70"
          />
          <div>
            <h1 className="text-base font-black tracking-tight leading-tight">HIDDEN LABEL</h1>
            <p className="text-[10px] text-white/80 font-bold uppercase tracking-wider">
              Staff Portal • Work Allocation
            </p>
          </div>
        </div>
        <Link
          href="/pos"
          className="flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-colors"
        >
          <ArrowLeft size={14} />
          <span>POS Terminal</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <WorkAllocation role="staff" />
      </main>
    </div>
  );
}
