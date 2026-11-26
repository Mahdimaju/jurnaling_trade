import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { CalculatorView } from "@/components/CalculatorView";

export const metadata: Metadata = {
  title: "Kalkulator Risiko",
};

export default function HomePage() {
  return (
    <AppShell>
      <CalculatorView />
    </AppShell>
  );
}
