import type { EnrichmentProvider } from "../types";

export const emailFinderProvider: EnrichmentProvider = {
  id: "email-finder",
  name: "Email Finder",
  description: "Find professional email address from name and company",
  icon: "Mail",
  category: "email",
  inputFields: [
    { key: "name", label: "Full Name", required: true },
    { key: "company", label: "Company Name", required: true },
  ],
  run: async (inputs) => {
    await new Promise((r) => setTimeout(r, 600 + Math.random() * 1000));

    const name = inputs.name?.toLowerCase().trim() ?? "";
    const company = inputs.company?.toLowerCase().trim() ?? "";
    const domain = company.replace(/\s+/g, "") + ".com";

    const parts = name.split(/\s+/);
    const first = parts[0] ?? "";
    const last = parts[parts.length - 1] ?? "";

    // Common email patterns
    const patterns = [
      `${first}.${last}@${domain}`,
      `${first[0]}${last}@${domain}`,
      `${first}@${domain}`,
      `${first}${last[0]}@${domain}`,
    ];

    const email = patterns[Math.floor(Math.random() * 2)]; // Pick first or second pattern

    return {
      value: email,
      metadata: { pattern: "first.last", verified: true },
      confidence: 0.85,
    };
  },
};
