import type { EnrichmentProvider } from "../types";

const companyData: Record<string, { domain: string; employees: string; industry: string; description: string }> = {
  stripe: { domain: "stripe.com", employees: "8,000+", industry: "Financial Technology", description: "Financial infrastructure for the internet. Millions of companies use Stripe to accept payments." },
  datadog: { domain: "datadoghq.com", employees: "5,500+", industry: "Cloud Monitoring", description: "Monitoring and analytics platform for cloud-scale applications." },
  snowflake: { domain: "snowflake.com", employees: "6,800+", industry: "Cloud Data Platform", description: "Cloud-based data warehousing company enabling data storage and analytics." },
  figma: { domain: "figma.com", employees: "1,500+", industry: "Design Tools", description: "Collaborative interface design tool used by teams worldwide." },
  notion: { domain: "notion.so", employees: "800+", industry: "Productivity Software", description: "All-in-one workspace for notes, tasks, wikis, and databases." },
  vercel: { domain: "vercel.com", employees: "600+", industry: "Cloud Platform", description: "Frontend cloud platform for building and deploying web applications." },
  amplitude: { domain: "amplitude.com", employees: "1,000+", industry: "Product Analytics", description: "Digital analytics platform helping teams understand user behavior." },
  linear: { domain: "linear.app", employees: "120+", industry: "Project Management", description: "Issue tracking tool for software teams, built for speed." },
  retool: { domain: "retool.com", employees: "500+", industry: "Internal Tools", description: "Platform for building internal business applications quickly." },
  supabase: { domain: "supabase.io", employees: "200+", industry: "Backend as a Service", description: "Open-source Firebase alternative with Postgres database." },
  loom: { domain: "loom.com", employees: "400+", industry: "Video Communication", description: "Video messaging for work, making async communication easier." },
  webflow: { domain: "webflow.com", employees: "1,200+", industry: "Web Development", description: "Visual web development platform for building professional websites." },
};

export const companyInfoProvider: EnrichmentProvider = {
  id: "company-info",
  name: "Company Info",
  description: "Get company domain, size, industry, and description",
  icon: "Building2",
  category: "company",
  inputFields: [{ key: "company", label: "Company Name", required: true }],
  run: async (inputs) => {
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));

    const company = inputs.company?.toLowerCase().trim();
    const data = companyData[company];

    if (data) {
      return {
        value: `${data.domain} | ${data.employees} employees | ${data.industry}`,
        metadata: data,
        confidence: 0.95,
      };
    }

    // Generate plausible data for unknown companies
    const domain = `${company?.replace(/\s+/g, "")}.com`;
    return {
      value: `${domain} | 100-500 employees | Technology`,
      metadata: { domain, employees: "100-500", industry: "Technology", description: `${inputs.company} is a technology company.` },
      confidence: 0.6,
    };
  },
};
