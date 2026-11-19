import type { Metadata } from "next";
import { LockerApp } from "@/components/locker/locker-app";

export const metadata: Metadata = {
  title: "Locker mode — Learning Locker",
  description:
    "Put your phone in the lockbox and take a quiz. Score 80% or higher to open it.",
};

export default function LockerPage() {
  return <LockerApp />;
}
