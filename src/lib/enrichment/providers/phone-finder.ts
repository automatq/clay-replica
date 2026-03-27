import type { EnrichmentProvider } from "../types";

export const phoneFinderProvider: EnrichmentProvider = {
  id: "phone-finder",
  name: "Phone Finder",
  description: "Find direct phone number for a contact",
  icon: "Phone",
  category: "phone",
  inputFields: [
    { key: "name", label: "Full Name", required: true },
    { key: "company", label: "Company Name", required: false },
  ],
  run: async (inputs) => {
    await new Promise((r) => setTimeout(r, 1000 + Math.random() * 1500));

    // Generate a plausible US phone number
    const area = [415, 650, 408, 510, 628, 312, 212, 646, 917, 718][
      Math.floor(Math.random() * 10)
    ];
    const mid = Math.floor(Math.random() * 900) + 100;
    const end = Math.floor(Math.random() * 9000) + 1000;
    const phone = `+1 (${area}) ${mid}-${end}`;

    return {
      value: phone,
      metadata: { type: "direct", source: "mock" },
      confidence: 0.7,
    };
  },
};
