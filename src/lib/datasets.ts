import type { DataSource } from "@/lib/protocol";

export type ColumnKind =
  | "text"
  | "address"
  | "tx"
  | "amount"
  | "count"
  | "date"
  | "status"
  | "boolean"
  | "proposalMode";
export type DatasetColumn = {
  key: string;
  label: string;
  kind: ColumnKind;
  select: string;
};
export type Dataset = {
  id: string;
  source: DataSource;
  entity: string;
  label: string;
  group: string;
  description: string;
  orderBy: string;
  columns: DatasetColumn[];
  details?: DatasetColumn[];
};

const col = (
  key: string,
  label: string,
  kind: ColumnKind = "text",
  select = key,
): DatasetColumn => ({
  key,
  label,
  kind,
  select,
});

export const datasets: Dataset[] = [
  {
    id: "v2-ideas",
    source: "v2",
    entity: "ideas",
    label: "Ideas",
    group: "Funding",
    description: "Published ideas, authors, funding thresholds and status.",
    orderBy: "createdAt",
    columns: [
      col("id", "Idea ID"),
      col("title", "Title"),
      col("author", "Author", "address"),
      col("minimumNetFunding", "Minimum", "amount"),
      col("totalVotes", "Votes", "count"),
      col("createdAt", "Created", "date"),
    ],
  },
  {
    id: "v2-rounds",
    source: "v2",
    entity: "rounds",
    label: "Funding rounds",
    group: "Funding",
    description: "Round windows, winning ideas and capital committed.",
    orderBy: "updatedAtBlock",
    columns: [
      col("id", "Round"),
      col("active", "Active", "boolean"),
      col("settled", "Settled", "boolean"),
      col("totalPledged", "Pledged", "amount"),
      col("netFunding", "Net funding", "amount"),
      col("winningIdeaId", "Winner"),
      col("endTime", "End", "date"),
    ],
  },
  {
    id: "v2-votes",
    source: "v2",
    entity: "votes",
    label: "Votes",
    group: "Voting",
    description: "Individual votes recorded during funding rounds.",
    orderBy: "timestamp",
    columns: [
      col("roundId", "Round"),
      col("ideaId", "Idea"),
      col("voter", "Voter", "address"),
      col("amount", "Weight", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v2-pledges",
    source: "v2",
    entity: "pledges",
    label: "Pledges",
    group: "Voting",
    description: "USDC backing provided to ideas by round participants.",
    orderBy: "timestamp",
    columns: [
      col("roundId", "Round"),
      col("ideaId", "Idea"),
      col("voter", "Backer", "address"),
      col("amount", "Pledged", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v2-refunds",
    source: "v2",
    entity: "pledgeRefunds",
    label: "Pledge refunds",
    group: "Voting",
    description: "Returned conditional pledges and failed-round claims.",
    orderBy: "timestamp",
    columns: [
      col("roundId", "Round"),
      col("ideaId", "Idea"),
      col("voter", "Backer", "address"),
      col("amount", "Refunded", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v2-grants",
    source: "v2",
    entity: "grantPayouts",
    label: "Grant payouts",
    group: "Execution",
    description: "Winning grants and released tranche balances.",
    orderBy: "updatedAtBlock",
    columns: [
      col("roundId", "Round"),
      col("ideaId", "Idea"),
      col("author", "Author", "address"),
      col("totalGrant", "Grant", "amount"),
      col("released", "Released", "amount"),
      col("initialClaimed", "Initial claimed", "boolean"),
    ],
  },
  {
    id: "v2-milestones",
    source: "v2",
    entity: "milestoneRequests",
    label: "Milestone proofs",
    group: "Execution",
    description: "Backer review requests, weight and grace deadlines.",
    orderBy: "updatedAtBlock",
    columns: [
      col("ideaId", "Idea"),
      col("roundId", "Round"),
      col("stage", "Stage", "count"),
      col("active", "Active", "boolean"),
      col("backerApproveWeight", "Approve weight", "amount"),
      col("backerRejectWeight", "Reject weight", "amount"),
      col("graceDeadline", "Grace ends", "date"),
    ],
  },
  {
    id: "v2-distributions",
    source: "v2",
    entity: "distributions",
    label: "Distributions",
    group: "Execution",
    description: "USDC transfers from settled grants.",
    orderBy: "timestamp",
    columns: [
      col("roundId", "Round"),
      col("ideaId", "Idea"),
      col("amount", "Amount", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v2-reviews",
    source: "v2",
    entity: "reviews",
    label: "Idea reviews",
    group: "People",
    description: "Idea review notes and reviewer identities.",
    orderBy: "timestamp",
    columns: [
      col("ideaId", "Idea"),
      col("reviewer", "Reviewer", "address"),
      col("comment", "Comment"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v2-accounts",
    source: "v2",
    entity: "accounts",
    label: "Accounts",
    group: "People",
    description: "Indexed participants and reputation progression.",
    orderBy: "updatedAtBlock",
    columns: [
      col("address", "Account", "address"),
      col("reputation", "Reputation", "count"),
      col("winningVotes", "Winning votes", "count"),
      col("createdIdeaCount", "Ideas", "count"),
      col("isCurator", "Curator", "boolean"),
      col("isReviewer", "Reviewer", "boolean"),
    ],
  },
  {
    id: "v3-communities",
    source: "v3",
    entity: "communities",
    label: "Communities",
    group: "Community",
    description: "Factory-created communities, Hubs and treasuries.",
    orderBy: "createdAt",
    columns: [
      col("communityId", "Community"),
      col("name", "Name"),
      col("active", "Active", "boolean"),
      col("creator", "Creator", "address"),
      col("treasury", "Treasury", "address"),
      col("createdAt", "Created", "date"),
    ],
  },
  {
    id: "v3-members",
    source: "v3",
    entity: "communityMembers",
    label: "Members",
    group: "Community",
    description: "Membership, admins, validators and staked USDC.",
    orderBy: "updatedAt",
    columns: [
      col("community.name", "Community", "text", "community { name }"),
      col("account", "Account", "address"),
      col("active", "Active", "boolean"),
      col("isAdmin", "Admin", "boolean"),
      col("isValidator", "Validator", "boolean"),
      col("membershipStake", "Stake", "amount"),
    ],
  },
  {
    id: "v3-proposals",
    source: "v3",
    entity: "communityProposals",
    label: "Proposals",
    group: "Governance",
    description: "Admin/member binary and slate proposals with outcomes.",
    orderBy: "updatedAt",
    columns: [
      col("community.name", "Community", "text", "community { name }"),
      col("proposalId", "Proposal"),
      col("mode", "Voting mode", "proposalMode"),
      col("status", "Status", "status"),
      col("round.roundId", "Slate round", "text", "round { roundId }"),
      col("creator", "Creator", "address"),
      col("yesVotes", "Binary yes", "amount"),
      col("noVotes", "Binary no", "amount"),
      col("settled", "Binary settled", "boolean"),
      col("executionAmount", "Execution budget", "amount"),
    ],
  },
  {
    id: "v3-slate-rounds",
    source: "v3",
    entity: "communitySlateRounds",
    label: "Slate rounds",
    group: "Governance",
    description: "Community slate elections and winning proposals.",
    orderBy: "updatedAt",
    columns: [
      col("community.name", "Community", "text", "community { name }"),
      col("roundId", "Round"),
      col("origin", "Origin", "count"),
      col("totalVotes", "Votes", "amount"),
      col("winningProposalId", "Winner"),
      col("winningVotes", "Winner votes", "amount"),
      col("settled", "Settled", "boolean"),
      col("executionAmount", "Execution budget", "amount"),
      col("votingDeadline", "Deadline", "date"),
    ],
  },
  {
    id: "v3-binary-votes",
    source: "v3",
    entity: "communityBinaryVotes",
    label: "Binary votes",
    group: "Governance",
    description: "Yes/no votes on binary community proposals.",
    orderBy: "timestamp",
    columns: [
      col("round.roundId", "Round", "text", "round { roundId }"),
      col("proposal.proposalId", "Proposal", "text", "proposal { proposalId }"),
      col("voter", "Voter", "address"),
      col("choice", "Choice", "count"),
      col("amount", "Weight", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v3-slate-votes",
    source: "v3",
    entity: "communitySlateVotes",
    label: "Slate votes",
    group: "Governance",
    description: "Votes allocated to candidates in slate rounds.",
    orderBy: "timestamp",
    columns: [
      col("proposal.proposalId", "Proposal", "text", "proposal { proposalId }"),
      col("voter", "Voter", "address"),
      col("amount", "Weight", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v3-plans",
    source: "v3",
    entity: "communityExecutionPlans",
    label: "Execution plans",
    group: "Execution",
    description: "20/40/40 budgets, supporters and milestone progress.",
    orderBy: "updatedAt",
    columns: [
      col("community.name", "Community", "text", "community { name }"),
      col("planId", "Plan"),
      col("status", "Status", "status"),
      col("budget", "Budget", "amount"),
      col("releasedAmount", "Released", "amount"),
      col("supporterCount", "Supporters", "count"),
      col("currentMilestone", "Milestone", "count"),
    ],
  },
  {
    id: "v3-milestones",
    source: "v3",
    entity: "communityMilestoneReviews",
    label: "Milestone reviews",
    group: "Execution",
    description: "Supporter approval weights, outcomes and released funds.",
    orderBy: "updatedAt",
    columns: [
      col("plan.planId", "Plan", "text", "plan { planId }"),
      col("milestone", "Stage", "count"),
      col("yesWeight", "Approve", "amount"),
      col("noWeight", "Reject", "amount"),
      col("reviewerCount", "Reviewers", "count"),
      col("approved", "Approved", "boolean"),
      col("releasedAmount", "Released", "amount"),
    ],
  },
  {
    id: "v3-support",
    source: "v3",
    entity: "communityWinnerSupports",
    label: "Winner supporters",
    group: "Execution",
    description: "Snapshot of eligible supporters for a winning proposal.",
    orderBy: "id",
    columns: [
      col("plan.planId", "Plan", "text", "plan { planId }"),
      col("supporter", "Supporter", "address"),
      col("weight", "Weight", "amount"),
    ],
  },
  {
    id: "v3-refunds",
    source: "v3",
    entity: "communityExecutionRefundClaims",
    label: "Execution refunds",
    group: "Execution",
    description: "Unused proposal budgets reclaimed by supporters.",
    orderBy: "timestamp",
    columns: [
      col("plan.planId", "Plan", "text", "plan { planId }"),
      col("supporter", "Supporter", "address"),
      col("amount", "Refunded", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v3-validator-decisions",
    source: "v3",
    entity: "communityValidatorDecisions",
    label: "Validator decisions",
    group: "Validation",
    description: "Validator reviews of member-submitted proposals.",
    orderBy: "timestamp",
    columns: [
      col("proposal.proposalId", "Proposal", "text", "proposal { proposalId }"),
      col("validator", "Validator", "address"),
      col("approved", "Approved", "boolean"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v3-validator-epochs",
    source: "v3",
    entity: "communityValidatorEpoches",
    label: "Validator epochs",
    group: "Validation",
    description: "Reward epochs, participation and finalization.",
    orderBy: "updatedAt",
    columns: [
      col("community.name", "Community", "text", "community { name }"),
      col("epochId", "Epoch"),
      col("activeValidatorCount", "Validators", "count"),
      col("rewardPerValidator", "Reward each", "amount"),
      col("finalized", "Finalized", "boolean"),
      col("endTime", "End", "date"),
    ],
  },
  {
    id: "v3-validator-rewards",
    source: "v3",
    entity: "communityValidatorRewardClaims",
    label: "Validator rewards",
    group: "Validation",
    description: "USDC rewards claimed by validators.",
    orderBy: "timestamp",
    columns: [
      col("epoch.epochId", "Epoch", "text", "epoch { epochId }"),
      col("validator", "Validator", "address"),
      col("amount", "Amount", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
  },
  {
    id: "v3-withdrawals",
    source: "v3",
    entity: "communityWithdrawals",
    label: "Treasury withdrawals",
    group: "Treasury",
    description: "Multisig withdrawal requests and execution state.",
    orderBy: "updatedAt",
    columns: [
      col("community.name", "Community", "text", "community { name }"),
      col("requestId", "Request"),
      col("recipient", "Recipient", "address"),
      col("amount", "Amount", "amount"),
      col("approvals", "Approvals", "count"),
      col("executed", "Executed", "boolean"),
      col("createdAt", "Created", "date"),
    ],
  },
  {
    id: "v3-admin-actions",
    source: "v3",
    entity: "communityAdminActions",
    label: "Admin actions",
    group: "Treasury",
    description: "Multisig changes to community administration.",
    orderBy: "updatedAt",
    columns: [
      col("community.name", "Community", "text", "community { name }"),
      col("requestId", "Request"),
      col("action", "Action", "count"),
      col("target", "Target", "address"),
      col("approvals", "Approvals", "count"),
      col("executed", "Executed", "boolean"),
      col("createdAt", "Created", "date"),
    ],
  },
  {
    id: "v3-hub-sources",
    source: "v3",
    entity: "communityHubSources",
    label: "Hub sources",
    group: "Infrastructure",
    description: "Indexed CommunityHub data-source addresses.",
    orderBy: "id",
    columns: [
      col("id", "Hub", "address"),
      col("community.name", "Community", "text", "community { name }"),
    ],
  },
  {
    id: "v3-treasury-sources",
    source: "v3",
    entity: "communityTreasurySources",
    label: "Treasury sources",
    group: "Infrastructure",
    description: "Indexed CommunityTreasury data-source addresses.",
    orderBy: "id",
    columns: [
      col("id", "Treasury", "address"),
      col("community.name", "Community", "text", "community { name }"),
    ],
  },
  {
    id: "v3-module-sources",
    source: "v3",
    entity: "communityModuleSources",
    label: "Module sources",
    group: "Infrastructure",
    description: "Membership, proposal, voting and milestone module addresses.",
    orderBy: "id",
    columns: [
      col("id", "Module", "address"),
      col("kind", "Type", "status"),
      col("community.name", "Community", "text", "community { name }"),
    ],
  },
  {
    id: "v2-revenue-state",
    source: "v2",
    entity: "protocolRevenueStates",
    label: "Revenue state",
    group: "Revenue",
    description:
      "Event-derived revenue policies and accruals, not total custody, APY or investor ownership.",
    orderBy: "updatedAtBlock",
    columns: [
      col("id", "Pool", "address"),
      col("currentPolicyKnown", "Policy known", "boolean"),
      col("currentTreasury", "Current treasury", "address"),
      col("currentShareBps", "Share (bps)", "count"),
      col("accrued", "Accrued", "amount"),
      col("claimed", "Claimed", "amount"),
      col("pending", "Pending", "amount"),
      col("scheduled", "Policy scheduled", "boolean"),
    ],
    details: [
      col("scheduledTreasury", "Scheduled treasury", "address"),
      col("scheduledShareBps", "Scheduled share (bps)", "count"),
      col("readyAt", "Policy ready at", "date"),
      col("firstObservedBlock", "First observed block", "count"),
      col("updatedAtBlock", "Updated block", "count"),
    ],
  },
  {
    id: "v2-revenue-rounds",
    source: "v2",
    entity: "fundingRoundRevenues",
    label: "Round revenue policy",
    group: "Revenue",
    description:
      "Per-round treasury policy, observed fee base and accrued revenue. An unobserved base is not a zero fee.",
    orderBy: "updatedAtBlock",
    columns: [
      col("roundId", "Round"),
      col("pool.id", "Pool", "address", "pool { id }"),
      col("treasuryAddress", "Treasury", "address"),
      col("shareBps", "Share (bps)", "count"),
      col("baseObserved", "Fee base observed", "boolean"),
      col("eligibleFee", "Eligible fee", "amount"),
      col("totalFee", "Total fee", "amount"),
      col("accrued", "Accrued", "amount"),
    ],
    details: [
      col("round.id", "Round record", "text", "round { id }"),
      col("treasury.id", "Receiver record", "text", "treasury { id }"),
      col("createdAtBlock", "Created block", "count"),
      col("updatedAtBlock", "Updated block", "count"),
    ],
  },
  {
    id: "v2-revenue-receivers",
    source: "v2",
    entity: "protocolRevenueReceivers",
    label: "Revenue receivers",
    group: "Revenue",
    description:
      "Treasury receiver discovery and event-observed collection/release. Tracking may cover only partial history.",
    orderBy: "updatedAtBlock",
    columns: [
      col("id", "Receiver", "address"),
      col("pool.id", "Pool", "address", "pool { id }"),
      col("discoveryStatus", "Discovery", "status"),
      col("templateStarted", "Tracking started", "boolean"),
      col("payeeCount", "Payees", "count"),
      col("pending", "Pending", "amount"),
      col("observedCollected", "Observed collected", "amount"),
      col("observedReleased", "Observed released", "amount"),
    ],
    details: [
      col("token", "Token", "address"),
      col("accrued", "Accrued", "amount"),
      col("claimed", "Claimed", "amount"),
      col("firstObservedBlock", "First observed block", "count"),
      col("trackingStartedAtBlock", "Tracking start block", "count"),
      col("updatedAtBlock", "Updated block", "count"),
    ],
  },
  {
    id: "v2-revenue-beneficiaries",
    source: "v2",
    entity: "revenueBeneficiaries",
    label: "Revenue beneficiaries",
    group: "Revenue",
    description:
      "Receiver payees, basis-point shares and observed releases, not investor ownership or guaranteed yield.",
    orderBy: "updatedAtBlock",
    columns: [
      col("treasury.id", "Receiver", "address", "treasury { id }"),
      col("address", "Beneficiary", "address"),
      col("shareBps", "Share (bps)", "count"),
      col("observedReleased", "Observed released", "amount"),
      col("updatedAtBlock", "Updated block", "count"),
    ],
  },
  {
    id: "v2-revenue-events",
    source: "v2",
    entity: "revenueEvents",
    label: "Revenue events",
    group: "Revenue",
    description:
      "Revenue policy, accrual, collection and release events with transaction/log provenance.",
    orderBy: "blockNumber",
    columns: [
      col("kind", "Event", "status"),
      col("pool.id", "Pool", "address", "pool { id }"),
      col("treasury.id", "Receiver", "address", "treasury { id }"),
      col("payee", "Payee", "address"),
      col("amount", "Amount", "amount"),
      col("timestamp", "Time", "date"),
      col("txHash", "Transaction", "tx"),
    ],
    details: [
      col("round.id", "Round revenue record", "text", "round { id }"),
      col("shareBps", "Share (bps)", "count"),
      col("readyAt", "Policy ready at", "date"),
      col("eligibleFee", "Eligible fee", "amount"),
      col("totalFee", "Total fee", "amount"),
      col("logIndex", "Log index", "count"),
      col("blockNumber", "Block", "count"),
    ],
  },
  {
    id: "v4-indexes",
    source: "v4",
    entity: "v4Indexes",
    label: "Observed index",
    group: "Sponsored execution",
    description:
      "Registry-scoped observed events only, not complete history, wallet count or paid-out Treasury income.",
    orderBy: "updatedAtBlock",
    columns: [
      col("registry", "Registry", "address"),
      col("coverage", "Coverage", "status"),
      col("observedRequests", "Observed requests", "count"),
      col("observedCompleted", "Observed completed", "count"),
      col("observedApprovedGross", "Approved gross", "amount"),
      col("observedExecutorWithdrawn", "Executor withdrawn", "amount"),
      col("observedFeesCollected", "Fees collected", "amount"),
      col("observedFeesForwarded", "Fees forwarded", "amount"),
    ],
    details: [
      col("chainId", "Chain ID", "count"),
      col("firstObservedBlock", "First observed block", "count"),
      col("updatedAtBlock", "Updated block", "count"),
    ],
  },
  {
    id: "v4-contract-states",
    source: "v4",
    entity: "v4ContractStates",
    label: "Contract state",
    group: "Sponsored execution",
    description:
      "End-of-event-block RPC state for requests, policies, consents, escrows and routers. Null fields or complete=false can mean a failed read, not zero.",
    orderBy: "updatedAtBlock",
    columns: [
      col("address", "Contract", "address"),
      col("kind", "Kind", "status"),
      col("root", "Registry root", "address"),
      col("complete", "Read complete", "boolean"),
      col("status", "Raw status", "count"),
      col("organizer", "Organizer", "address"),
      col("executor", "Executor", "address"),
      col("budget", "Budget", "amount"),
      col("remainingBudget", "Remaining budget", "amount"),
      col("updatedAt", "Updated", "date"),
    ],
    details: [
      col("chainId", "Chain ID", "count"),
      col("directoryId", "Directory ID"),
      col("request", "Request", "address"),
      col("communityPolicy", "Community policy", "address"),
      col("humanOrganizer", "Human organizer", "address"),
      col("requestHash", "Request hash"),
      col("sponsor", "Sponsor", "address"),
      col("usdc", "USDC token", "address"),
      col("community", "Community", "address"),
      col("consent", "Consent", "address"),
      col("feeReceiver", "Fee receiver", "address"),
      col("decisionAuthority", "Decision authority", "address"),
      col("applicationCount", "Applications", "count"),
      col("selectedApplication", "Selected application"),
      col("deliveryEscrow", "Delivery escrow", "address"),
      col("reservedBudget", "Reserved budget", "amount"),
      col("refundCredit", "Refund credit", "amount"),
      col("approvedGross", "Approved gross", "amount"),
      col("earnedFee", "Earned fee", "amount"),
      col("feeBps", "Fee (bps)", "count"),
      col("totalCredits", "Total credits", "amount"),
      col("currentMilestone", "Current milestone", "count"),
      col("reviewId", "Review ID"),
      col("proofHash", "Proof hash"),
      col("deliveryDeadline", "Delivery deadline", "date"),
      col("reviewDeadline", "Review deadline", "date"),
      col("originalPopulation", "Original population", "count"),
      col("excludedPopulation", "Excluded population", "count"),
      col("eligiblePopulation", "Eligible population", "count"),
      col("threshold", "Threshold", "count"),
      col("snapshotBlock", "Snapshot block", "count"),
      col("processedApplications", "Processed applications", "count"),
      col("electorateSealed", "Electorate sealed", "boolean"),
      col("funded", "Funded", "boolean"),
      col("refundedToOrganizer", "Refunded to organizer", "amount"),
      col(
        "organizerRefundEntitlement",
        "Organizer refund entitlement",
        "amount",
      ),
      col("policyHash", "Policy hash"),
      col("consentHash", "Consent hash"),
      col("expiresAt", "Expires", "date"),
      col("requiredApprovals", "Required approvals", "count"),
      col("consumed", "Consumed", "boolean"),
      col("discoveredAtBlock", "Discovered block", "count"),
      col("updatedAtBlock", "Updated block", "count"),
    ],
  },
  {
    id: "v4-applications",
    source: "v4",
    entity: "v4Applications",
    label: "Request applications",
    group: "Sponsored execution",
    description:
      "Applications restricted to root-verified request addresses. The schema has no application root field; request discovery is required first. Hashes are not offchain brief contents.",
    orderBy: "blockNumber",
    columns: [
      col("request", "Request", "address"),
      col("applicationId", "Application"),
      col("executor", "Executor", "address"),
      col("price", "Price", "amount"),
      col("withdrawn", "Withdrawn", "boolean"),
      col("blockNumber", "Observed block", "count"),
    ],
    details: [
      col("proposalHash", "Proposal hash"),
      col("agreementHash", "Agreement hash"),
      col("scheduleHash", "Schedule hash"),
    ],
  },
  {
    id: "v4-events",
    source: "v4",
    entity: "v4Events",
    label: "Sponsored events",
    group: "Sponsored execution",
    description:
      "Exact transaction/log provenance and ordered typed ABI parameters, not retrieved offchain briefs or complete history.",
    orderBy: "blockNumber",
    columns: [
      col("name", "Event"),
      col("contract", "Contract", "address"),
      col("contractKind", "Contract kind", "status"),
      col("root", "Registry root", "address"),
      col("timestamp", "Time", "date"),
      col("transactionHash", "Transaction", "tx"),
      col("logIndex", "Log index", "count"),
      col("blockNumber", "Block", "count"),
    ],
    details: [
      col("chainId", "Chain ID", "count"),
      col("parameterNames", "Parameter names"),
      col("parameterTypes", "Parameter types"),
      col("parameterValues", "Parameter values"),
      col("blockHash", "Block hash"),
    ],
  },
];

export const datasetById = new Map(datasets.map((item) => [item.id, item]));

// Defaults are reviewed public examples, never a claim about a configured deployment.
export const V4_PUBLIC_REGISTRY = "0xb8fe319064978bf88c008aeaeee28d00d7271102";
export const V4_CHAIN_ID = 5_042_002;

function validatedV4Root(root: string | null) {
  if (!root || !/^0x[\da-f]{40}$/i.test(root) || /^0x0{40}$/i.test(root)) {
    throw new Error("A nonzero trusted V4 registry is required.");
  }
  return root.toLowerCase();
}

export function buildV4RequestScopeQuery(
  v4Root: string | null = V4_PUBLIC_REGISTRY,
  page = 0,
  pageSize = 1000,
) {
  const root = validatedV4Root(v4Root);
  return `query V4RequestScope {
  _meta { block { number } hasIndexingErrors }
  requests: v4ContractStates(first: ${pageSize}, skip: ${page * pageSize}, orderBy: id, orderDirection: asc, where: { root: "${root}", chainId: "${V4_CHAIN_ID}", kind: "SponsoredRequest" }) {
    address
  }
}`;
}

export function buildDatasetQuery(
  dataset: Dataset,
  page = 0,
  pageSize = 25,
  v4Root: string | null = V4_PUBLIC_REGISTRY,
  v4Requests?: readonly string[],
) {
  const fields = [
    ...new Set([
      "id",
      ...[...dataset.columns, ...(dataset.details ?? [])].map(
        (column) => column.select,
      ),
    ]),
  ];
  const queryPrefixes: Record<DataSource, string> = {
    v2: "Funding",
    v3: "Community",
    v4: "Sponsored",
  };
  let where = "";
  let note = "";
  let variables = "";
  if (dataset.source === "v4") {
    const root = validatedV4Root(v4Root);
    note = `# V4 observed-only scope: Arc Testnet ${V4_CHAIN_ID}, registry ${root}.\n`;
    if (dataset.entity === "v4Applications") {
      // No root relationship exists in this schema. Only a trusted request allowlist can scope applications.
      const requests = v4Requests?.map(validatedV4Root);
      variables = requests ? "" : "($requests: [Bytes!]! = [])";
      const requestFilter = requests
        ? JSON.stringify([...new Set(requests)])
        : "$requests";
      where = `, where: { request_in: ${requestFilter}, id_gte: "${V4_CHAIN_ID}:", id_lt: "${V4_CHAIN_ID};" }`;
      if (!requests)
        note += `# First run the V4 request-scope starter query for this registry; paginate it.\n# Set requests in Query Variables to its verified request addresses, then run this query.\n# An empty requests list intentionally returns no applications, not proof of no activity.\n`;
    } else {
      const rootField = dataset.entity === "v4Indexes" ? "registry" : "root";
      where = `, where: { ${rootField}: "${root}", chainId: "${V4_CHAIN_ID}" }`;
    }
  }
  return `${note}query ${queryPrefixes[dataset.source]}${dataset.label.replace(/[^a-zA-Z]/g, "")}${variables} {
  _meta { block { number } hasIndexingErrors }
  records: ${dataset.entity}(first: ${pageSize + 1}, skip: ${page * pageSize}, orderBy: ${dataset.orderBy}, orderDirection: desc${where}) {
    ${fields.join("\n    ")}
  }
}`;
}
