import type { EnrichmentProvider } from "../types";

export const aiResearchProvider: EnrichmentProvider = {
  id: "ai-research",
  name: "AI Research Agent",
  description: "Use AI to research a company or person and generate a summary",
  icon: "Bot",
  category: "ai",
  inputFields: [
    { key: "name", label: "Person/Company Name", required: true },
    { key: "company", label: "Company (if person)", required: false },
  ],
  run: async (inputs) => {
    await new Promise((r) => setTimeout(r, 1500 + Math.random() * 2000));

    const name = inputs.name ?? "Unknown";
    const company = inputs.company;

    const summaries = company
      ? [
          `${name} is a key decision-maker at ${company}, known for driving strategic initiatives in their domain. They have a strong track record of scaling teams and implementing innovative solutions. Good candidate for executive-level outreach.`,
          `${name} at ${company} has been instrumental in the company's growth strategy. They frequently speak at industry events and are active on LinkedIn. Recommend personalized outreach referencing their recent posts about team scaling.`,
          `Research indicates ${name} is leading a major initiative at ${company}. They previously worked at two notable startups in the same space. Strong fit for our enterprise tier given their experience with similar tools.`,
        ]
      : [
          `${name} is a well-established company in the technology sector with strong growth metrics. They recently raised a significant funding round and are expanding their engineering team. Good ICP fit.`,
          `${name} has been featured in several industry publications recently. Their product-led growth strategy has resulted in rapid adoption. Key contacts to target: VP Engineering, Head of Growth.`,
          `${name} appears to be in an expansion phase with multiple open roles posted. They use a modern tech stack and have expressed interest in data enrichment solutions at recent conferences.`,
        ];

    const summary = summaries[Math.floor(Math.random() * summaries.length)];

    return {
      value: summary,
      metadata: { model: "claygent-v2", tokensUsed: Math.floor(Math.random() * 500) + 200 },
      confidence: 0.75,
    };
  },
};
