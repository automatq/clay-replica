import type { EnrichmentProvider } from "../types";

export const linkedinLookupProvider: EnrichmentProvider = {
  id: "linkedin-lookup",
  name: "LinkedIn Lookup",
  description: "Find LinkedIn profile URL for a contact",
  icon: "Linkedin",
  category: "social",
  inputFields: [
    { key: "name", label: "Full Name", required: true },
    { key: "company", label: "Company Name", required: false },
  ],
  run: async (inputs) => {
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 800));

    const name = inputs.name?.toLowerCase().trim() ?? "";
    const slug = name.replace(/[^a-z]/g, "").replace(/\s+/g, "");

    return {
      value: `https://linkedin.com/in/${slug}`,
      metadata: { connections: Math.floor(Math.random() * 4000) + 500 },
      confidence: 0.9,
    };
  },
};
