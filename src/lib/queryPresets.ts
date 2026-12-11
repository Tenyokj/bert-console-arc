import type { DataSource } from "@/lib/protocol";
import {
  buildDatasetQuery,
  buildV4RequestScopeQuery,
  datasetById,
} from "@/lib/datasets";

export type QueryPreset = {
  id: string;
  label: string;
  description: string;
  source: DataSource;
  query: string;
  variables?: string;
};

export const queryPresets: QueryPreset[] = [
  {
    id: "v3-communities",
    label: "Communities",
    description: "Latest V3.2 community deployments",
    source: "v3",
    query:
      "query Communities {\n  communities(first: 10, orderBy: createdAt, orderDirection: desc) {\n    id\n    communityId\n    name\n    active\n    treasury\n    hub\n    createdAt\n  }\n}",
  },
  {
    id: "v3-proposals",
    label: "Proposals",
    description: "Recent governance proposals",
    source: "v3",
    query:
      "query Proposals {\n  communityProposals(first: 10, orderBy: updatedAt, orderDirection: desc) {\n    proposalId\n    status\n    mode\n    origin\n    executionAmount\n    community { name }\n  }\n}",
  },
  {
    id: "v3-milestones",
    label: "Milestones",
    description: "Latest supporter reviews",
    source: "v3",
    query:
      "query Reviews {\n  communityMilestoneReviews(first: 10, orderBy: updatedAt, orderDirection: desc) {\n    milestone\n    settled\n    approved\n    yesWeight\n    noWeight\n    reviewerCount\n    plan { community { name } }\n  }\n}",
  },
  {
    id: "v3-members",
    label: "Members",
    description: "Recent community members",
    source: "v3",
    query:
      "query Members {\n  communityMembers(first: 10, orderBy: joinedAt, orderDirection: desc) {\n    account\n    active\n    isAdmin\n    isValidator\n    community { name }\n  }\n}",
  },
  {
    id: "v2-stats",
    label: "Protocol stats",
    description: "Funding totals and round count",
    source: "v2",
    query:
      'query ProtocolStats {\n  protocolStats(id: "current") {\n    totalTreasury\n    totalDeposited\n    totalDistributed\n    totalIdeas\n    totalRounds\n    activeRounds\n  }\n}',
  },
  {
    id: "v2-ideas",
    label: "Funding ideas",
    description: "Latest published ideas",
    source: "v2",
    query:
      "query Ideas {\n  ideas(first: 10, orderBy: createdAt, orderDirection: desc) {\n    id\n    title\n    author\n    minimumNetFunding\n    totalVotes\n  }\n}",
  },
  {
    id: "v2-rounds",
    label: "Voting rounds",
    description: "Round outcomes and pledged capital",
    source: "v2",
    query:
      "query Rounds {\n  rounds(first: 10, orderBy: id, orderDirection: desc) {\n    id\n    active\n    settled\n    totalPledged\n    winningIdeaId\n    backerMilestones\n  }\n}",
  },
  ...[
    ["v2-revenue-state", "Policy, accruals and pending revenue"],
    ["v2-revenue-rounds", "Per-round fee base and treasury policy"],
    ["v2-revenue-receivers", "Receiver discovery and observed transfers"],
    ["v2-revenue-beneficiaries", "Payee shares and observed releases"],
    ["v2-revenue-events", "Revenue events with log provenance"],
    ["v4-indexes", "Public registry observed-only counters"],
    ["v4-contract-states", "Event-block state; nullable RPC reads"],
    ["v4-events", "Root-scoped typed ABI event parameters"],
  ].map(([id, description]): QueryPreset => {
    const dataset = datasetById.get(id)!;
    return {
      id,
      label: dataset.label,
      description,
      source: dataset.source,
      query: buildDatasetQuery(dataset, 0, 10),
    };
  }),
  {
    id: "v4-request-scope",
    label: "Application request scope",
    description: "Step 1: discover root-verified request addresses",
    source: "v4",
    query: `# Public Arc Testnet registry only, not all V4 deployments.\n# Paginate skip by 1000 until requests is empty. Use addresses in the applications starter.\n${buildV4RequestScopeQuery()}`,
  },
  {
    id: "v4-applications",
    label: "Request applications",
    description: "Step 2: set requests from the scope query in Variables",
    source: "v4",
    query: buildDatasetQuery(datasetById.get("v4-applications")!, 0, 10),
    variables: '{\n  "requests": []\n}',
  },
];
