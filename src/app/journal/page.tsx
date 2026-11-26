import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { JournalView } from "@/components/JournalView";

export const metadata: Metadata = {
  title: "Jurnal Trading",
};

export default function JournalPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-6 text-sm text-[#9AA7B8]">
            Memuat halaman jurnal...
          </div>
        }
      >
        <JournalView />
      </Suspense>
    </AppShell>
  );
}
