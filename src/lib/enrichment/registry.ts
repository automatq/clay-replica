import type { EnrichmentProvider } from "./types";
import { companyInfoProvider } from "./providers/company-info";
import { emailFinderProvider } from "./providers/email-finder";
import { phoneFinderProvider } from "./providers/phone-finder";
import { linkedinLookupProvider } from "./providers/linkedin-lookup";
import { jobChangesProvider } from "./providers/job-changes";
import { aiResearchProvider } from "./providers/ai-research";

const providers = new Map<string, EnrichmentProvider>();

[
  companyInfoProvider,
  emailFinderProvider,
  phoneFinderProvider,
  linkedinLookupProvider,
  jobChangesProvider,
  aiResearchProvider,
].forEach((p) => providers.set(p.id, p));

export function getProvider(id: string): EnrichmentProvider | undefined {
  return providers.get(id);
}

export function getAllProviders(): EnrichmentProvider[] {
  return Array.from(providers.values());
}

export { providers };
