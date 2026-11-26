import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { SettingsView } from "@/components/SettingsView";

export const metadata: Metadata = {
  title: "Profil Risiko",
};

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsView />
    </AppShell>
  );
}
