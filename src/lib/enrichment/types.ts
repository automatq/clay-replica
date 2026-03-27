export interface EnrichmentProvider {
  id: string;
  name: string;
  description: string;
  icon: string; // lucide icon name
  category: "company" | "contact" | "email" | "phone" | "social" | "ai";
  inputFields: { key: string; label: string; required: boolean }[];
  run: (inputs: Record<string, string>) => Promise<EnrichmentResult>;
}

export interface EnrichmentResult {
  value: string;
  metadata?: Record<string, unknown>;
  confidence?: number;
}

export interface WaterfallProvider {
  providerId: string;
  inputMapping: Record<string, string>;
}

export interface EnrichmentConfig {
  providerId?: string;
  inputMapping?: Record<string, string>; // provider input key -> column id
  waterfall?: WaterfallProvider[];       // ordered list of providers for waterfall mode
}
