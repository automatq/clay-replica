import { NextResponse } from "next/server";
import { getAllProviders } from "@/lib/enrichment/registry";

export async function GET() {
  const providers = getAllProviders().map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    icon: p.icon,
    category: p.category,
    inputFields: p.inputFields,
  }));
  return NextResponse.json(providers);
}
