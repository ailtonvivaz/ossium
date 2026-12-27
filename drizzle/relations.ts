import { relations } from "drizzle-orm/relations";
import { user, organization, prIssueComment, trackedPr, trackedIssue, bountyIssue, account, session, customTemplate, gsocOrganization, gsocProject, userGithubToken, userStats, gsocProposal, gsocTip, forumPost, forumLike, forumRepost } from "./schema";

export const organizationRelations = relations(organization, ({one, many}) => ({
	user: one(user, {
		fields: [organization.userId],
		references: [user.id]
	}),
	bountyIssues: many(bountyIssue),
	trackedIssues: many(trackedIssue),
	trackedPrs: many(trackedPr),
	customTemplates: many(customTemplate),
}));

export const userRelations = relations(user, ({many}) => ({
	organizations: many(organization),
	prIssueComments: many(prIssueComment),
	bountyIssues_createdBy: many(bountyIssue, {
		relationName: "bountyIssue_createdBy_user_id"
	}),
	bountyIssues_claimedBy: many(bountyIssue, {
		relationName: "bountyIssue_claimedBy_user_id"
	}),
	accounts: many(account),
	sessions: many(session),
	trackedIssues: many(trackedIssue),
	trackedPrs: many(trackedPr),
	customTemplates: many(customTemplate),
	userGithubTokens: many(userGithubToken),
	userStats: many(userStats),
	gsocProposals: many(gsocProposal),
	gsocTipsSubmitted: many(gsocTip),
	forumPosts: many(forumPost),
	forumLikes: many(forumLike),
	forumReposts: many(forumRepost),
}));

export const prIssueCommentRelations = relations(prIssueComment, ({one}) => ({
	user: one(user, {
		fields: [prIssueComment.userId],
		references: [user.id]
	}),
	trackedPr: one(trackedPr, {
		fields: [prIssueComment.trackedPrId],
		references: [trackedPr.id]
	}),
	trackedIssue: one(trackedIssue, {
		fields: [prIssueComment.trackedIssueId],
		references: [trackedIssue.id]
	}),
}));

export const trackedPrRelations = relations(trackedPr, ({one, many}) => ({
	prIssueComments: many(prIssueComment),
	user: one(user, {
		fields: [trackedPr.userId],
		references: [user.id]
	}),
	organization: one(organization, {
		fields: [trackedPr.organizationId],
		references: [organization.id]
	}),
}));

export const trackedIssueRelations = relations(trackedIssue, ({one, many}) => ({
	prIssueComments: many(prIssueComment),
	user: one(user, {
		fields: [trackedIssue.userId],
		references: [user.id]
	}),
	organization: one(organization, {
		fields: [trackedIssue.organizationId],
		references: [organization.id]
	}),
}));

export const bountyIssueRelations = relations(bountyIssue, ({one}) => ({
	organization: one(organization, {
		fields: [bountyIssue.organizationId],
		references: [organization.id]
	}),
	user_createdBy: one(user, {
		fields: [bountyIssue.createdBy],
		references: [user.id],
		relationName: "bountyIssue_createdBy_user_id"
	}),
	user_claimedBy: one(user, {
		fields: [bountyIssue.claimedBy],
		references: [user.id],
		relationName: "bountyIssue_claimedBy_user_id"
	}),
}));

export const accountRelations = relations(account, ({one}) => ({
	user: one(user, {
		fields: [account.userId],
		references: [user.id]
	}),
}));

export const sessionRelations = relations(session, ({one}) => ({
	user: one(user, {
		fields: [session.userId],
		references: [user.id]
	}),
}));

export const customTemplateRelations = relations(customTemplate, ({one}) => ({
	user: one(user, {
		fields: [customTemplate.userId],
		references: [user.id]
	}),
	organization: one(organization, {
		fields: [customTemplate.organizationId],
		references: [organization.id]
	}),
}));

export const gsocProjectRelations = relations(gsocProject, ({one}) => ({
	gsocOrganization: one(gsocOrganization, {
		fields: [gsocProject.organizationId],
		references: [gsocOrganization.id]
	}),
}));

export const gsocOrganizationRelations = relations(gsocOrganization, ({many}) => ({
	gsocProjects: many(gsocProject),
}));

export const userGithubTokenRelations = relations(userGithubToken, ({one}) => ({
	user: one(user, {
		fields: [userGithubToken.userId],
		references: [user.id]
	}),
}));

export const userStatsRelations = relations(userStats, ({one}) => ({
	user: one(user, {
		fields: [userStats.userId],
		references: [user.id]
	}),
}));

export const gsocProposalRelations = relations(gsocProposal, ({one}) => ({
	user: one(user, {
		fields: [gsocProposal.userId],
		references: [user.id]
	}),
}));

export const gsocTipRelations = relations(gsocTip, ({one}) => ({
	submittedByUser: one(user, {
		fields: [gsocTip.submittedBy],
		references: [user.id]
	}),
}));

export const forumPostRelations = relations(forumPost, ({one}) => ({
	user: one(user, {
		fields: [forumPost.userId],
		references: [user.id]
	}),
}));

export const forumLikeRelations = relations(forumLike, ({one}) => ({
	post: one(forumPost, {
		fields: [forumLike.postId],
		references: [forumPost.id]
	}),
	user: one(user, {
		fields: [forumLike.userId],
		references: [user.id]
	}),
}));

export const forumRepostRelations = relations(forumRepost, ({one}) => ({
	post: one(forumPost, {
		fields: [forumRepost.postId],
		references: [forumPost.id]
	}),
	user: one(user, {
		fields: [forumRepost.userId],
		references: [user.id]
	}),
}));
