import { boolean, foreignKey, integer, numeric, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";

export const organization = pgTable("organization", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	displayName: text("display_name"),
	avatarUrl: text("avatar_url"),
	userId: text("user_id").notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "organization_user_id_user_id_fk"
	}).onDelete("cascade"),
]);

export const prIssueComment = pgTable("pr_issue_comment", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	trackedPrId: text("tracked_pr_id"),
	trackedIssueId: text("tracked_issue_id"),
	content: text().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "pr_issue_comment_user_id_user_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.trackedPrId],
		foreignColumns: [trackedPr.id],
		name: "pr_issue_comment_tracked_pr_id_tracked_pr_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.trackedIssueId],
		foreignColumns: [trackedIssue.id],
		name: "pr_issue_comment_tracked_issue_id_tracked_issue_id_fk"
	}).onDelete("cascade"),
]);

export const verification = pgTable("verification", {
	id: text().primaryKey().notNull(),
	identifier: text().notNull(),
	value: text().notNull(),
	expiresAt: timestamp("expires_at", { mode: 'string' }).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }),
});

export const bountyIssue = pgTable("bounty_issue", {
	id: text().primaryKey().notNull(),
	organizationId: text("organization_id"),
	createdBy: text("created_by").notNull(),
	issueUrl: text("issue_url").notNull(),
	repoOwner: text("repo_owner").notNull(),
	repoName: text("repo_name").notNull(),
	issueNumber: integer("issue_number").notNull(),
	title: text().notNull(),
	description: text(),
	bountyAmount: numeric("bounty_amount", { precision: 10, scale: 2 }).notNull(),
	currency: text().default('USD').notNull(),
	status: text().default('open').notNull(),
	assignedTo: text("assigned_to"),
	claimedBy: text("claimed_by"),
	claimedAt: timestamp("claimed_at", { mode: 'string' }),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	paidAt: timestamp("paid_at", { mode: 'string' }),
	requirements: text(),
	difficulty: text(),
	estimatedHours: integer("estimated_hours"),
	tags: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	expiresAt: timestamp("expires_at", { mode: 'string' }),
}, (table) => [
	foreignKey({
		columns: [table.organizationId],
		foreignColumns: [organization.id],
		name: "bounty_issue_organization_id_organization_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.createdBy],
		foreignColumns: [user.id],
		name: "bounty_issue_created_by_user_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.claimedBy],
		foreignColumns: [user.id],
		name: "bounty_issue_claimed_by_user_id_fk"
	}),
]);

export const account = pgTable("account", {
	id: text().primaryKey().notNull(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id").notNull(),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at", { mode: 'string' }),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { mode: 'string' }),
	scope: text(),
	password: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).notNull(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "account_user_id_user_id_fk"
	}).onDelete("cascade"),
]);

export const session = pgTable("session", {
	id: text().primaryKey().notNull(),
	expiresAt: timestamp("expires_at", { mode: 'string' }).notNull(),
	token: text().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id").notNull(),
	deviceLabel: text("device_label"),
	location: text("location"),
	revokedAt: timestamp("revoked_at", { mode: 'string' }),
	lastActiveAt: timestamp("last_active_at", { mode: 'string' }),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "session_user_id_user_id_fk"
	}).onDelete("cascade"),
	unique("session_token_unique").on(table.token),
]);

export const contributor = pgTable("contributor", {
	id: text().primaryKey().notNull(),
	githubUsername: text("github_username").notNull(),
	githubId: integer("github_id").notNull(),
	name: text(),
	avatarUrl: text("avatar_url"),
	bio: text(),
	company: text(),
	location: text(),
	blog: text(),
	twitterUsername: text("twitter_username"),
	totalCommits: integer("total_commits").default(0),
	totalPrs: integer("total_prs").default(0),
	totalIssues: integer("total_issues").default(0),
	totalReviews: integer("total_reviews").default(0),
	contributionScore: integer("contribution_score").default(0),
	followersCount: integer("followers_count").default(0),
	publicRepos: integer("public_repos").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	lastSyncedAt: timestamp("last_synced_at", { mode: 'string' }),
}, (table) => [
	unique("contributor_github_username_unique").on(table.githubUsername),
	unique("contributor_github_id_unique").on(table.githubId),
]);

export const trackedIssue = pgTable("tracked_issue", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	organizationId: text("organization_id"),
	issueNumber: integer("issue_number").notNull(),
	isCreatedByUser: boolean("is_created_by_user").default(false),
	repoOwner: text("repo_owner").notNull(),
	repoName: text("repo_name").notNull(),
	title: text().notNull(),
	state: text().notNull(),
	url: text().notNull(),
	customName: text("custom_name"),
	notes: text(),
	priority: text(),
	author: text(),
	authorAvatar: text("author_avatar"),
	labels: text(),
	commentsCount: integer("comments_count"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	lastSyncedAt: timestamp("last_synced_at", { mode: 'string' }),
	lastViewedAt: timestamp("last_viewed_at", { mode: 'string' }),
	latestActivityType: text("latest_activity_type"),
	latestActivityMessage: text("latest_activity_message"),
	latestActivityAuthor: text("latest_activity_author"),
	latestActivityAt: timestamp("latest_activity_at", { mode: 'string' }),
	aiAnalysisSummary: text("ai_analysis_summary"),
	aiComplexityScore: integer("ai_complexity_score"),
	aiSuggestedLabels: text("ai_suggested_labels"),
	aiAnalyzedAt: timestamp("ai_analyzed_at", { mode: 'string' }),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "tracked_issue_user_id_user_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.organizationId],
		foreignColumns: [organization.id],
		name: "tracked_issue_organization_id_organization_id_fk"
	}).onDelete("set null"),
]);

export const trackedPr = pgTable("tracked_pr", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	organizationId: text("organization_id"),
	prNumber: integer("pr_number").notNull(),
	isCreatedByUser: boolean("is_created_by_user").default(false),
	repoOwner: text("repo_owner").notNull(),
	repoName: text("repo_name").notNull(),
	title: text().notNull(),
	state: text().notNull(),
	url: text().notNull(),
	customName: text("custom_name"),
	notes: text(),
	priority: text(),
	author: text(),
	authorAvatar: text("author_avatar"),
	additions: integer(),
	deletions: integer(),
	changedFiles: integer("changed_files"),
	labels: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	lastSyncedAt: timestamp("last_synced_at", { mode: 'string' }),
	lastViewedAt: timestamp("last_viewed_at", { mode: 'string' }),
	latestActivityType: text("latest_activity_type"),
	latestActivityMessage: text("latest_activity_message"),
	latestActivityAuthor: text("latest_activity_author"),
	latestActivityAt: timestamp("latest_activity_at", { mode: 'string' }),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "tracked_pr_user_id_user_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.organizationId],
		foreignColumns: [organization.id],
		name: "tracked_pr_organization_id_organization_id_fk"
	}).onDelete("set null"),
]);

export const customTemplate = pgTable("custom_template", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	organizationId: text("organization_id"),
	name: text().notNull(),
	description: text(),
	type: text().notNull(),
	content: text().notNull(),
	isDefault: boolean("is_default").default(false),
	isPublic: boolean("is_public").default(false),
	usageCount: integer("usage_count").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "custom_template_user_id_user_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.organizationId],
		foreignColumns: [organization.id],
		name: "custom_template_organization_id_organization_id_fk"
	}).onDelete("cascade"),
]);

export const gsocOrganization = pgTable("gsoc_organization", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	description: text(),
	website: text(),
	logoUrl: text("logo_url"),
	githubOrg: text("github_org"),
	githubUrl: text("github_url"),
	participationYears: text("participation_years"),
	totalYears: integer("total_years").default(0),
	totalProjects: integer("total_projects").default(0),
	technologies: text(),
	topics: text(),
	contactEmail: text("contact_email"),
	ircChannel: text("irc_channel"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("gsoc_organization_slug_unique").on(table.slug),
]);

export const sponsoredAd = pgTable("sponsored_ad", {
	id: text().primaryKey().notNull(),
	sponsorName: text("sponsor_name").notNull(),
	sponsorLogo: text("sponsor_logo"),
	sponsorUrl: text("sponsor_url"),
	title: text().notNull(),
	description: text().notNull(),
	imageUrl: text("image_url"),
	ctaText: text("cta_text").default('Learn More').notNull(),
	ctaUrl: text("cta_url").notNull(),
	priority: integer().default(0),
	impressions: integer().default(0),
	clicks: integer().default(0),
	status: text().default('pending').notNull(),
	startDate: timestamp("start_date", { mode: 'string' }),
	endDate: timestamp("end_date", { mode: 'string' }),
	targetPages: text("target_pages"),
	targetTags: text("target_tags"),
	createdBy: text("created_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.createdBy],
		foreignColumns: [user.id],
		name: "sponsored_ad_created_by_user_id_fk"
	}).onDelete("set null"),
]);

export const user = pgTable("user", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	email: text().notNull(),
	emailVerified: boolean("email_verified").notNull(),
	image: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).notNull(),
	githubUsername: text("github_username"),
	githubConnected: boolean("github_connected").default(false).notNull(),
	lastGithubSync: timestamp("last_github_sync", { mode: 'string' }),
	isPremium: boolean('is_premium').default(false),
	premiumExpiresAt: timestamp('premium_expires_at'),
	bio: text(),
	website: text(),
	location: text(),
	twitterHandle: text("twitter_handle"),
	// GSoC applicant journey (also added to lib/db/schema.ts)
	gsocStage: text("gsoc_stage"),
	gsocProgress: text("gsoc_progress"),
}, (table) => [
	unique("user_email_unique").on(table.email),
	unique("user_github_username_unique").on(table.githubUsername),
]);


export const payments = pgTable('payments', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id),
  dodopayPaymentId: text('dodopay_payment_id').notNull().unique(),
  amount: integer('amount').notNull(), // in paise/cents
  currency: text('currency').default('INR'),
  status: text('status').notNull(), // pending, completed, failed, refunded
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const subscriptions = pgTable('subscriptions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  isActive: boolean('is_active').default(true),
  paymentId: text('payment_id'),
  dodopaySubscriptionId: text('dodopay_subscription_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const gsocProject = pgTable("gsoc_project", {
	id: text().primaryKey().notNull(),
	organizationId: text("organization_id").notNull(),
	year: integer().notNull(),
	title: text().notNull(),
	description: text(),
	studentName: text("student_name"),
	studentGithub: text("student_github"),
	mentorNames: text("mentor_names"),
	projectUrl: text("project_url"),
	repoUrl: text("repo_url"),
	status: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.organizationId],
		foreignColumns: [gsocOrganization.id],
		name: "gsoc_project_organization_id_gsoc_organization_id_fk"
	}).onDelete("cascade"),
]);

// GSoC Proposal Drafts (see lib/db/schema.ts for comments)
export const gsocProposal = pgTable("gsoc_proposal", {
	id: text('id').primaryKey().notNull(),
	userId: text('user_id').notNull(),
	gsocOrgSlug: text('gsoc_org_slug').notNull(),
	gsocOrgName: text('gsoc_org_name'),
	year: integer('year'),
	title: text('title').notNull(),
	content: text('content').notNull(),
	checklistState: text('checklist_state'),
	isPublic: boolean('is_public').notNull().default(false),
	createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "gsoc_proposal_user_id_user_id_fk"
	}).onDelete("cascade"),
]);

// GSoC Tips
export const gsocTip = pgTable("gsoc_tip", {
	id: text('id').primaryKey().notNull(),
	gsocOrgSlug: text('gsoc_org_slug'),
	year: integer('year'),
	question: text('question').notNull(),
	answer: text('answer').notNull(),
	submittedBy: text('submitted_by').notNull(),
	approved: boolean('approved').notNull().default(false),
	createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
	foreignKey({
		columns: [table.submittedBy],
		foreignColumns: [user.id],
		name: "gsoc_tip_submitted_by_user_id_fk"
	}).onDelete("cascade"),
]);

// Dedicated Community Forum posts (simple posts, optional org mention)
export const forumPost = pgTable("forum_post", {
	id: text('id').primaryKey().notNull(),
	userId: text('user_id').notNull(),
	title: text('title').notNull(),
	body: text('body').notNull(),
	orgSlug: text('org_slug'),
	imageUrl: text('image_url'),
	createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "forum_post_user_id_user_id_fk"
	}).onDelete("cascade"),
]);

export const forumLike = pgTable("forum_like", {
	id: text('id').primaryKey().notNull(),
	postId: text('post_id').notNull(),
	userId: text('user_id').notNull(),
	createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
	foreignKey({
		columns: [table.postId],
		foreignColumns: [forumPost.id],
		name: "forum_like_post_id_forum_post_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "forum_like_user_id_user_id_fk"
	}).onDelete("cascade"),
]);

export const forumRepost = pgTable("forum_repost", {
	id: text('id').primaryKey().notNull(),
	postId: text('post_id').notNull(),
	userId: text('user_id').notNull(),
	createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
	foreignKey({
		columns: [table.postId],
		foreignColumns: [forumPost.id],
		name: "forum_repost_post_id_forum_post_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "forum_repost_user_id_user_id_fk"
	}).onDelete("cascade"),
]);

export const forumDislike = pgTable("forum_dislike", {
	id: text('id').primaryKey().notNull(),
	postId: text('post_id').notNull(),
	userId: text('user_id').notNull(),
	createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
	foreignKey({
		columns: [table.postId],
		foreignColumns: [forumPost.id],
		name: "forum_dislike_post_id_forum_post_id_fk"
	}).onDelete("cascade"),
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "forum_dislike_user_id_user_id_fk"
	}).onDelete("cascade"),
]);

export const userGithubToken = pgTable("user_github_token", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	tokenEncrypted: text("token_encrypted").notNull(),
	tokenHash: text("token_hash").notNull(),
	scopes: text(),
	rateLimit: integer("rate_limit"),
	rateLimitRemaining: integer("rate_limit_remaining"),
	rateLimitReset: timestamp("rate_limit_reset", { mode: 'string' }),
	isActive: boolean("is_active").default(true),
	lastUsedAt: timestamp("last_used_at", { mode: 'string' }),
	errorCount: integer("error_count").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "user_github_token_user_id_user_id_fk"
	}).onDelete("cascade"),
	unique("user_github_token_token_hash_unique").on(table.tokenHash),
]);

export const userStats = pgTable("user_stats", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	githubUsername: text("github_username").notNull(),
	totalPrs: integer("total_prs").default(0).notNull(),
	mergedPrs: integer("merged_prs").default(0).notNull(),
	openPrs: integer("open_prs").default(0).notNull(),
	closedPrs: integer("closed_prs").default(0).notNull(),
	totalIssues: integer("total_issues").default(0).notNull(),
	closedIssues: integer("closed_issues").default(0).notNull(),
	openIssues: integer("open_issues").default(0).notNull(),
	totalAdditions: integer("total_additions").default(0).notNull(),
	totalDeletions: integer("total_deletions").default(0).notNull(),
	totalCommits: integer("total_commits").default(0).notNull(),
	contributionScore: integer("contribution_score").default(0).notNull(),
	lastSyncedAt: timestamp("last_synced_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: "user_stats_user_id_user_id_fk"
	}).onDelete("cascade"),
	unique("user_stats_user_id_unique").on(table.userId),
]);
