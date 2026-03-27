import type { EnrichmentProvider } from "../types";

const titles = [
  "VP of Engineering", "CTO", "Head of Sales", "Director of Product",
  "Engineering Manager", "Growth Lead", "Head of Marketing", "Senior Engineer",
  "VP of Revenue", "Chief of Staff", "Head of Operations",
];

const companies = [
  "Google", "Meta", "Amazon", "Microsoft", "Apple", "Salesforce",
  "HubSpot", "Slack", "Zoom", "Shopify", "Square", "Twilio",
];

export const jobChangesProvider: EnrichmentProvider = {
  id: "job-changes",
  name: "Job Changes",
  description: "Detect recent job changes for a contact",
  icon: "Briefcase",
  category: "contact",
  inputFields: [
    { key: "name", label: "Full Name", required: true },
  ],
  run: async (inputs) => {
    await new Promise((r) => setTimeout(r, 700 + Math.random() * 1000));

    const hasChange = Math.random() > 0.3;

    if (hasChange) {
      const prevTitle = titles[Math.floor(Math.random() * titles.length)];
      const prevCompany = companies[Math.floor(Math.random() * companies.length)];
      const daysAgo = Math.floor(Math.random() * 90) + 1;

      return {
        value: `Changed ${daysAgo}d ago from ${prevTitle} at ${prevCompany}`,
        metadata: {
          previousTitle: prevTitle,
          previousCompany: prevCompany,
          changeDate: new Date(Date.now() - daysAgo * 86400000).toISOString(),
          detected: true,
        },
        confidence: 0.8,
      };
    }

    return {
      value: "No recent changes detected",
      metadata: { detected: false },
      confidence: 0.9,
    };
  },
};
