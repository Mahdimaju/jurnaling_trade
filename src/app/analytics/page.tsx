import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { AnalyticsView } from "@/components/AnalyticsView";

export const metadata: Metadata = {
  title: "Dashboard Analitik",
};

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsView />
    </AppShell>
  );
}
