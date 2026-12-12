import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const businesses = pgTable('businesses', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  category: text('category'),
  website: text('website'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const analyses = pgTable(
  'analyses',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('queued'),
    input: jsonb('input'),
    partial: boolean('partial').notNull().default(false),
    isDemo: boolean('is_demo').notNull().default(false),
    summary: text('summary'),
    stats: jsonb('stats'),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [index('analyses_business_idx').on(t.businessId), index('analyses_demo_idx').on(t.isDemo)],
)

export const analysisEvents = pgTable(
  'analysis_events',
  {
    id: text('id').primaryKey(),
    analysisId: text('analysis_id')
      .notNull()
      .references(() => analyses.id, { onDelete: 'cascade' }),
    step: text('step').notNull(),
    status: text('status').notNull().default('running'),
    message: text('message').notNull(),
    payload: jsonb('payload'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('analysis_events_analysis_idx').on(t.analysisId, t.createdAt)],
)

export const sources = pgTable(
  'sources',
  {
    id: text('id').primaryKey(),
    analysisId: text('analysis_id')
      .notNull()
      .references(() => analyses.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    title: text('title'),
    sourceType: text('source_type').notNull().default('other'),
    status: text('status').notNull().default('discovered'),
    reviewCount: integer('review_count').notNull().default(0),
    error: text('error'),
  },
  (t) => [index('sources_analysis_idx').on(t.analysisId)],
)

export const sourcePages = pgTable(
  'source_pages',
  {
    urlHash: text('url_hash').primaryKey(),
    url: text('url').notNull(),
    markdown: text('markdown').notNull(),
    fetchedAt: timestamp('fetched_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('source_pages_url_idx').on(t.url)],
)

export const reviews = pgTable(
  'reviews',
  {
    id: text('id').primaryKey(),
    analysisId: text('analysis_id')
      .notNull()
      .references(() => analyses.id, { onDelete: 'cascade' }),
    sourceId: text('source_id').references(() => sources.id, { onDelete: 'set null' }),
    author: text('author'),
    rating: integer('rating'),
    text: text('text').notNull(),
    language: text('language'),
    reviewDate: timestamp('review_date', { withTimezone: true }),
    sourceUrl: text('source_url').notNull(),
    sentiment: text('sentiment'),
    sentimentScore: real('sentiment_score'),
    sentimentReason: text('sentiment_reason'),
    dedupeHash: text('dedupe_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('reviews_analysis_idx').on(t.analysisId),
    uniqueIndex('reviews_analysis_hash_uq').on(t.analysisId, t.dedupeHash),
  ],
)

export const issues = pgTable(
  'issues',
  {
    id: text('id').primaryKey(),
    analysisId: text('analysis_id')
      .notNull()
      .references(() => analyses.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    category: text('category').notNull(),
    summary: text('summary').notNull(),
    severity: integer('severity').notNull(),
    impact: integer('impact').notNull(),
    evidenceCount: integer('evidence_count').notNull().default(0),
    breakdown: jsonb('breakdown'),
    rank: integer('rank').notNull().default(0),
  },
  (t) => [index('issues_analysis_rank_idx').on(t.analysisId, t.rank)],
)

export const issueEvidence = pgTable(
  'issue_evidence',
  {
    issueId: text('issue_id')
      .notNull()
      .references(() => issues.id, { onDelete: 'cascade' }),
    reviewId: text('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'cascade' }),
    quote: text('quote').notNull(),
  },
  (t) => [primaryKey({ columns: [t.issueId, t.reviewId] })],
)

export const recommendations = pgTable('recommendations', {
  id: text('id').primaryKey(),
  issueId: text('issue_id')
    .notNull()
    .references(() => issues.id, { onDelete: 'cascade' }),
  action: text('action').notNull(),
  rationale: text('rationale').notNull(),
  effort: text('effort').notNull(),
  expectedImpact: text('expected_impact').notNull(),
})

export const replyDrafts = pgTable('reply_drafts', {
  id: text('id').primaryKey(),
  analysisId: text('analysis_id')
    .notNull()
    .references(() => analyses.id, { onDelete: 'cascade' }),
  issueId: text('issue_id').references(() => issues.id, { onDelete: 'cascade' }),
  reviewId: text('review_id'),
  tone: text('tone').notNull().default('professional'),
  content: text('content').notNull(),
})

export const monitors = pgTable('monitors', {
  id: text('id').primaryKey(),
  analysisId: text('analysis_id')
    .notNull()
    .references(() => analyses.id, { onDelete: 'cascade' }),
  olostepMonitorId: text('olostep_monitor_id'),
  url: text('url').notNull(),
  cadence: text('cadence').notNull().default('daily'),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: text('id').primaryKey(),
    analysisId: text('analysis_id')
      .notNull()
      .references(() => analyses.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    content: text('content').notNull(),
    citations: jsonb('citations'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('chat_messages_analysis_idx').on(t.analysisId, t.createdAt)],
)
