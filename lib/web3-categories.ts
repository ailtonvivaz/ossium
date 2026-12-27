/**
 * Category taxonomy for curated Web3 OSS catalog (lib/web3-oss.json).
 */

export type Web3CategoryId =
  | "protocol"
  | "layer2"
  | "defi"
  | "wallet"
  | "infrastructure"
  | "tooling"
  | "sdk"
  | "security"
  | "privacy"
  | "oracle"
  | "indexer"
  | "bridge"
  | "identity"
  | "nft"
  | "data"
  | "other";

export type Web3Category = {
  id: Web3CategoryId;
  label: string;
  description: string;
};

export const WEB3_CATEGORIES: readonly Web3Category[] = [
  {
    id: "protocol",
    label: "Protocol",
    description: "L1 clients, consensus, core chain software",
  },
  {
    id: "layer2",
    label: "Layer 2",
    description: "Rollups, L2 stacks, scaling",
  },
  {
    id: "defi",
    label: "DeFi",
    description: "AMMs, lending, DEXes, yield",
  },
  {
    id: "wallet",
    label: "Wallet",
    description: "Wallets & signing clients",
  },
  {
    id: "infrastructure",
    label: "Infrastructure",
    description: "RPC, explorers, nodes, ops",
  },
  {
    id: "tooling",
    label: "Tooling",
    description: "Compilers, frameworks, scaffolds",
  },
  {
    id: "sdk",
    label: "SDK",
    description: "Client libraries & SDKs",
  },
  {
    id: "security",
    label: "Security",
    description: "Auditing, fuzzing, analysis tools",
  },
  {
    id: "privacy",
    label: "Privacy",
    description: "ZK, private transactions, mixers",
  },
  {
    id: "oracle",
    label: "Oracle",
    description: "Price feeds & data oracles",
  },
  {
    id: "indexer",
    label: "Indexer",
    description: "Subgraphs, indexing frameworks",
  },
  {
    id: "bridge",
    label: "Bridge",
    description: "Cross-chain bridges & messaging",
  },
  {
    id: "identity",
    label: "Identity",
    description: "DID, credentials, identity",
  },
  {
    id: "nft",
    label: "NFT",
    description: "NFT standards & marketplaces",
  },
  {
    id: "data",
    label: "Data",
    description: "Analytics & on-chain data",
  },
  {
    id: "other",
    label: "Other",
    description: "Everything else of quality",
  },
];

export const WEB3_CATEGORY_IDS = new Set<string>(
  WEB3_CATEGORIES.map((c) => c.id)
);

export function isWeb3CategoryId(value: string): value is Web3CategoryId {
  return WEB3_CATEGORY_IDS.has(value);
}

export function parseWeb3CategoriesParam(raw: string): Web3CategoryId[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: Web3CategoryId[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim().toLowerCase();
    if (!id || seen.has(id) || !isWeb3CategoryId(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= 12) break;
  }
  return out;
}

export function web3CategoryLabel(id: string): string {
  return WEB3_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
