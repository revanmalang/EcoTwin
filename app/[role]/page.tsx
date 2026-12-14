"use client";
import { notFound } from "next/navigation";
import { use } from "react";
import Shell from "@/components/hr/Shell";
import Ops, { OPS_TABS } from "@/components/hr/Ops";
import { ROLES, Role } from "@/lib/hr";

export default function Page({ params }: { params: Promise<{ role: string }> }) {
  const { role } = use(params);
  if (!(role in OPS_TABS)) notFound();
  const r = role as Role;
  return <Shell role={r} title={`Portal ${ROLES[r]}`} tabs={OPS_TABS[role]} render={(t) => <Ops key={t} role={role} tab={t} />} />;
}
