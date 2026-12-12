import { eq } from 'drizzle-orm'
import db from '@/db'
import {
  analyses,
  analysisEvents,
  businesses,
  issueEvidence,
  issues,
  recommendations,
  replyDrafts,
  reviews,
  sources,
} from '@/db/schema'
import { computeImpact } from '@/lib/impact'
import { newId } from '@/lib/ids'

export const DEMO_BUSINESS = {
  id: 'biz_demo_butt_karahi',
  name: 'Butt Karahi',
  city: 'Lahore',
  category: 'restaurant',
  website: 'https://buttkarahi.com',
}

const DEMO_SOURCES = [
  {
    id: 'src_demo_google',
    url: 'https://www.google.com/maps/place/Butt+Karahi,+Lahore',
    title: 'Butt Karahi · Google Maps',
    sourceType: 'google_maps',
    reviewCount: 12,
  },
  {
    id: 'src_demo_foodpanda',
    url: 'https://www.foodpanda.pk/restaurant/butt-karahi',
    title: 'Butt Karahi delivery · Foodpanda',
    sourceType: 'foodpanda',
    reviewCount: 10,
  },
  {
    id: 'src_demo_tripadvisor',
    url: 'https://www.tripadvisor.com/Restaurant_Review-Butt-Karahi-Lahore',
    title: 'Butt Karahi · Tripadvisor',
    sourceType: 'tripadvisor',
    reviewCount: 4,
  },
  {
    id: 'src_demo_facebook',
    url: 'https://www.facebook.com/buttkarahiofficial/reviews',
    title: 'Butt Karahi · Facebook',
    sourceType: 'facebook',
    reviewCount: 3,
  },
  {
    id: 'src_demo_website',
    url: 'https://buttkarahi.com/reviews',
    title: 'Butt Karahi · Website',
    sourceType: 'website',
    reviewCount: 4,
  },
] as const

type SourceKey = 'google' | 'foodpanda' | 'tripadvisor' | 'facebook' | 'website'

interface DemoReview {
  rating: number
  author: string
  text: string
  source: SourceKey
  daysAgo: number
}

// Public review text, written to read like real reviews for the demo business.
const DEMO_REVIEWS: DemoReview[] = [
  { rating: 5, author: 'Hamza Tariq', source: 'google', daysAgo: 3, text: 'The karahi is still the best in town. Fresh, fiery, and the naan came out hot. Worth the drive from DHA.' },
  { rating: 1, author: 'Sana Malik', source: 'google', daysAgo: 5, text: 'Waited 45 minutes for a table on Saturday night and another 30 for the food. Nobody told us how long it would take. The karahi was good but the wait ruined it.' },
  { rating: 5, author: 'Usman Raza', source: 'google', daysAgo: 8, text: 'Imran the waiter took great care of us. Asked about spice level and kept the water coming. Rare service in Lahore.' },
  { rating: 2, author: 'Nadia Khan', source: 'foodpanda', daysAgo: 2, text: 'Ordered delivery through Foodpanda. The food arrived cold, and the naan was hard as a rock. For these prices I expected better.' },
  { rating: 3, author: 'Bilal Ahmed', source: 'google', daysAgo: 6, text: 'Food is good but parking is impossible. We circled Gulberg for 20 minutes and ended up parking three streets away.' },
  { rating: 4, author: 'Ayesha Siddiqui', source: 'google', daysAgo: 12, text: 'Came on a Tuesday and it was perfect. Quick seating, hot food, friendly staff. Weekend crowd is a different story.' },
  { rating: 1, author: 'Faisal Sheikh', source: 'google', daysAgo: 9, text: 'Found a hair in the raita. They replaced it but no apology, no manager came over. That is not okay for a place this famous.' },
  { rating: 5, author: 'Zainab Ali', source: 'google', daysAgo: 15, text: "The mutton karahi is unreal. Rich, tender, and the masala is spot on. My family's go-to for years." },
  { rating: 2, author: 'Kamran Butt', source: 'google', daysAgo: 4, text: 'Service has gone downhill. We had to wave down three waiters to get the bill. Understaffed on weekends.' },
  { rating: 4, author: 'Maryam Javed', source: 'google', daysAgo: 18, text: 'Great food, a bit pricey now. Two people, one karahi and drinks came to almost 8k. Still worth it once in a while.' },
  { rating: 1, author: 'Ali Hassan', source: 'google', daysAgo: 1, text: 'Waited over an hour for takeaway. People who ordered after us got their food first. No system, no update.' },
  { rating: 5, author: 'Fatima Noor', source: 'google', daysAgo: 22, text: 'The team is warm and the food is honest. They remembered our usual order. This is why we keep coming back.' },
  { rating: 1, author: 'Order #88213', source: 'foodpanda', daysAgo: 3, text: "Delivered an hour late and cold. The karahi leaked all over the bag. Support said they'd check but nobody got back to me." },
  { rating: 2, author: 'Hira S.', source: 'foodpanda', daysAgo: 7, text: 'Portion was smaller than last time and the naan was stale. The chicken was dry too. Disappointed.' },
  { rating: 5, author: 'Rohail A.', source: 'foodpanda', daysAgo: 10, text: 'Best BBQ in the city. Delivery was faster than expected and the food was still hot. Packaging was clean.' },
  { rating: 1, author: 'M. Owais', source: 'foodpanda', daysAgo: 4, text: 'They forgot half the order and the rider blamed the restaurant. Restaurant blamed the rider. I paid for food I never got.' },
  { rating: 3, author: 'Abeer F.', source: 'foodpanda', daysAgo: 14, text: "Taste is good but it's too oily for me. Also got charged for extra raita I didn't order." },
  { rating: 4, author: 'Danish K.', source: 'foodpanda', daysAgo: 20, text: 'Solid chicken karahi, generous portion. Would order again on a weekday, not on a weekend.' },
  { rating: 1, author: 'Tania Rauf', source: 'foodpanda', daysAgo: 2, text: "Second time in a row the order was cold. It's 15 minutes away, there's no excuse. Fix your packaging." },
  { rating: 2, author: 'Shahid M.', source: 'foodpanda', daysAgo: 11, text: 'Half the karahi was bones. I know mutton has bones but this was mostly bones. Not worth 4,500.' },
  { rating: 5, author: 'Maria Q.', source: 'foodpanda', daysAgo: 25, text: 'Ordered for a family dinner and everyone loved it. Spicy, fresh, and the naan survived the ride. Impressive.' },
  { rating: 1, author: 'Rehan Ali', source: 'foodpanda', daysAgo: 5, text: 'The rider waited 25 minutes at the restaurant because the food was not ready. My food was lukewarm by the time it arrived. Please prep faster on weekends.' },
  { rating: 2, author: 'DavidK_88', source: 'tripadvisor', daysAgo: 8, text: 'Famous name, chaotic experience. We visited on a Friday evening: 50 minute wait, noisy, and the bill took ages. The karahi itself was excellent, which makes it frustrating.' },
  { rating: 5, author: 'Sarah M', source: 'tripadvisor', daysAgo: 30, text: "Came here on a friend's recommendation from Islamabad. The flavors are bold and the staff explained the menu patiently. A true Lahore experience." },
  { rating: 3, author: 'travelbug_9', source: 'tripadvisor', daysAgo: 16, text: 'Good food, average cleanliness. The table was sticky and the washroom needed attention. For a place this busy they need more staff cleaning.' },
  { rating: 4, author: 'AhmedB', source: 'tripadvisor', daysAgo: 40, text: "Big portions, fair prices compared to the fancy places. Busy but that's a good sign. Go early to avoid the wait." },
  { rating: 5, author: 'Sobia Rafiq', source: 'facebook', daysAgo: 13, text: 'Our anniversary dinner was perfect. They even gave us a corner table. Thank you to the manager for the kindness!' },
  { rating: 1, author: 'Junaid V.', source: 'facebook', daysAgo: 6, text: 'Reserved a table for 8pm, arrived to find it given away. Manager shrugged. Two hours of waiting with kids. Never again.' },
  { rating: 2, author: 'Nimra S', source: 'facebook', daysAgo: 19, text: "The food was fine but the AC wasn't working and the seating area smelled. On a hot day that's miserable." },
  { rating: 5, author: 'Customer note', source: 'website', daysAgo: 24, text: 'We drive from Johar Town just for the karahi. Hot, fresh, and the staff treats you like family.' },
  { rating: 2, author: 'Anonymous', source: 'website', daysAgo: 9, text: 'Ordered catering for an office event. Arrived 40 minutes late and short of plates. Food was good, logistics were not.' },
  { rating: 4, author: 'Hassan T', source: 'website', daysAgo: 33, text: 'The online menu is clear and prices are honest. Pickup was ready on time. Delivery is the weak spot.' },
  { rating: 2, author: 'Waqas N.', source: 'google', daysAgo: 7, text: 'Great food, terrible parking. Valet was full and the street was jammed. We left and ordered delivery instead.' },
]

const SOURCE_BY_KEY: Record<SourceKey, (typeof DEMO_SOURCES)[number]> = {
  google: DEMO_SOURCES[0],
  foodpanda: DEMO_SOURCES[1],
  tripadvisor: DEMO_SOURCES[2],
  facebook: DEMO_SOURCES[3],
  website: DEMO_SOURCES[4],
}

interface DemoIssue {
  id: string
  label: string
  category: string
  summary: string
  severity: number
  reviewIndexes: number[]
  recommendation: { action: string; rationale: string; effort: string; expectedImpact: string }
  replies: Record<'professional' | 'warm' | 'brief', string>
}

const DEMO_ISSUES: DemoIssue[] = [
  {
    id: 'iss_demo_1',
    label: 'Slow service at peak hours',
    category: 'wait time',
    summary:
      'Weekend waits are the top complaint: 30-50 minutes for a table and again for food, with no updates from staff. Several guests also report takeaway orders being overtaken.',
    severity: 5,
    reviewIndexes: [1, 8, 10, 21, 22, 27],
    recommendation: {
      action: 'Add one server and one runner on Friday-Sunday evenings, and give waiting guests a time estimate.',
      rationale: 'Six reviews blame weekend waits, not the food. Staffing and expectation-setting fix the perceived delay cheaply.',
      effort: 'medium',
      expectedImpact: 'high',
    },
    replies: {
      professional:
        'Thank you for telling us about the wait on Saturday. You are right that 45 minutes for a table and another 30 for food is too long, and we are adding staff on weekend evenings to fix it. If you give us another chance, please ask for the manager and we will make sure your table is looked after. The team at Butt Karahi',
      warm:
        'We are really sorry about that Saturday night wait, and we are glad you told us. Long waits are exactly what we are working on right now: more hands on deck on weekends and honest time estimates while you wait. We would love the chance to host you properly next time. The team at Butt Karahi',
      brief:
        'You are right about the weekend wait, and we apologize. We are adding staff on Friday-Sunday evenings. Please give us another try and ask for the manager. The team at Butt Karahi',
    },
  },
  {
    id: 'iss_demo_2',
    label: 'Cold food on delivery',
    category: 'delivery',
    summary:
      'Delivery customers repeatedly report cold food, leaked packaging, and long rider waits at the restaurant. Two reviewers say it happened more than once.',
    severity: 4,
    reviewIndexes: [3, 12, 18, 21],
    recommendation: {
      action: 'Switch to sealed, insulated delivery packaging and prep delivery orders before the rider arrives.',
      rationale: 'Four reviews mention temperature and leaks, and two are repeat complaints. Packaging and prep timing are the direct causes.',
      effort: 'low',
      expectedImpact: 'high',
    },
    replies: {
      professional:
        'Thank you for flagging the cold delivery order. We have heard it more than once this month and we are moving to insulated, sealed packaging plus earlier prep for delivery orders. If your last order was affected, contact us at the restaurant and we will make it right. The team at Butt Karahi',
      warm:
        'Cold food after a 15-minute ride is simply not good enough, and we are sorry. We are fixing it with better packaging and preparing delivery orders before the rider arrives. Please give us another order, and tell us it is your second try. The team at Butt Karahi',
      brief:
        'We are sorry the order arrived cold. We are switching to insulated packaging and prepping delivery orders earlier. Please contact us for your next order and we will make it right. The team at Butt Karahi',
    },
  },
  {
    id: 'iss_demo_3',
    label: 'Parking is a nightmare',
    category: 'other',
    summary:
      'Guests love the food but circle Gulberg for 20 minutes looking for parking, and some leave without eating. Valet fills up on busy nights.',
    severity: 3,
    reviewIndexes: [4, 32],
    recommendation: {
      action: 'Reserve two nearby parking spots for valet on weekends and publish a one-line parking guide on the site.',
      rationale: 'Two reviews say parking lost them as dine-in customers. A clear arrival guide is cheap and immediate.',
      effort: 'low',
      expectedImpact: 'medium',
    },
    replies: {
      professional:
        'Thank you for the honest note about parking. We are expanding valet capacity on weekends and adding a parking guide to our website so guests know where to go before arriving. We hope to welcome you inside next time. The team at Butt Karahi',
      warm:
        'We are sorry you ended up parking three streets away. Gulberg parking is genuinely hard, so we are adding valet spots and a simple arrival guide on the site. Next time, call ahead and we will save you a space if we can. The team at Butt Karahi',
      brief:
        'Sorry about the parking. We are adding weekend valet capacity and publishing a parking guide. Please call ahead next time and we will help. The team at Butt Karahi',
    },
  },
  {
    id: 'iss_demo_4',
    label: 'Inconsistent food quality',
    category: 'food quality',
    summary:
      'Some orders arrive with stale naan, dry chicken, or mostly bones. Reviewers compare it unfavorably to previous visits, which points to inconsistent kitchen checks.',
    severity: 3,
    reviewIndexes: [13, 19, 14],
    recommendation: {
      action: 'Add a final quality check on naan freshness and portion balance before every order leaves the kitchen.',
      rationale: 'Three reviews describe avoidable inconsistency, not bad recipes. A checklist at the pass is a low-cost fix.',
      effort: 'low',
      expectedImpact: 'medium',
    },
    replies: {
      professional:
        'Thank you for the detailed feedback on your order. Stale naan and uneven portions are not what we want to serve, and we are adding a final check before orders leave the kitchen. Please give us another opportunity to get it right. The team at Butt Karahi',
      warm:
        'Hearing that the naan was stale stings, because we know how good it is fresh. We are putting a quality check at the pass for naan and portions. Next time it happens, tell us at the counter and we will remake it on the spot. The team at Butt Karahi',
      brief:
        'Sorry about the stale naan and uneven portion. We are adding a final quality check on every order. We would love to make your next one right. The team at Butt Karahi',
    },
  },
  {
    id: 'iss_demo_5',
    label: 'Table hygiene on busy nights',
    category: 'hygiene',
    summary:
      'A few guests mention sticky tables, an unattended washroom, and a hair in the raita. None were offered a manager follow-up, which made it worse.',
    severity: 4,
    reviewIndexes: [6, 24, 28],
    recommendation: {
      action: 'Assign a floor cleaner per shift and require a manager apology for any hygiene complaint.',
      rationale: 'Three hygiene mentions, including foreign object in food. Escalation is the difference between a complaint and a lost customer.',
      effort: 'low',
      expectedImpact: 'high',
    },
    replies: {
      professional:
        'Thank you for raising this, and we are sorry. A hair in the raita and sticky tables are below our standard, and you should have seen a manager. We are assigning a dedicated floor cleaner per shift and requiring manager follow-up on every hygiene complaint. The team at Butt Karahi',
      warm:
        'We are genuinely sorry, and you are right to expect better. We are adding a dedicated cleaner each shift and making sure a manager stops by for any hygiene concern. If you come back, please ask for the manager directly. The team at Butt Karahi',
      brief:
        'Sorry about the hygiene issue. We are adding a dedicated floor cleaner per shift and a manager follow-up policy. Thank you for telling us. The team at Butt Karahi',
    },
  },
  {
    id: 'iss_demo_6',
    label: 'Feels overpriced for the portion',
    category: 'pricing',
    summary:
      'Guests enjoy the food but question the value: bone-heavy karahi, extra charges, and a bill near 8k for two. Transparency matters more than the price itself.',
    severity: 2,
    reviewIndexes: [9, 16, 19],
    recommendation: {
      action: 'Show weight per portion on the menu and review extras like raita charges at the till.',
      rationale: 'Three reviews question value, not taste. Honest portion info and no surprise charges address it directly.',
      effort: 'low',
      expectedImpact: 'medium',
    },
    replies: {
      professional:
        'Thank you for the feedback on value. You are right that surprise charges and bone-heavy portions feel unfair. We are adding portion weights to the menu and reviewing the extras at the till. We appreciate the push to be more transparent. The team at Butt Karahi',
      warm:
        'We hear you on the price, and we want the value to feel as good as the food. We are putting portion weights on the menu and cleaning up the extra charges. Tell us next time and we will walk through the order with you. The team at Butt Karahi',
      brief:
        'Thanks for the honest note on pricing. We are showing portion weights and reviewing extra charges. We want the value to match the food. The team at Butt Karahi',
    },
  },
]

const DEMO_STRENGTHS = [
  { label: 'BBQ flavor', summary: 'Multiple reviewers call the karahi the best in the city.', reviewIndexes: [0, 7, 14, 20, 23, 29] },
  { label: 'Friendly waiters', summary: 'Guests name individual staff as the reason they return.', reviewIndexes: [2, 11, 23, 26] },
  { label: 'Family favorite', summary: 'Long-time regulars bring their families from across Lahore.', reviewIndexes: [7, 20, 29] },
]

const DAY = 86_400_000

function sentimentFor(rating: number): 'positive' | 'neutral' | 'negative' {
  if (rating >= 4) return 'positive'
  if (rating === 3) return 'neutral'
  return 'negative'
}

export async function ensureDemoAnalysis(): Promise<string> {
  const existing = (
    await db.select().from(analyses).where(eq(analyses.isDemo, true)).limit(1)
  )[0]
  if (existing?.status === 'ready') return existing.id
  if (existing) await db.delete(analyses).where(eq(analyses.id, existing.id))

  const analysisId = 'ana_demo_butt_karahi'
  const now = Date.now()

  await db.insert(businesses).values(DEMO_BUSINESS).onConflictDoNothing()
  await db.insert(analyses).values({
    id: analysisId,
    businessId: DEMO_BUSINESS.id,
    status: 'queued',
    isDemo: true,
    input: {
      businessName: DEMO_BUSINESS.name,
      city: DEMO_BUSINESS.city,
      category: DEMO_BUSINESS.category,
      website: DEMO_BUSINESS.website,
    },
    startedAt: new Date(now - 96_000),
  })

  await db.insert(sources).values(
    DEMO_SOURCES.map((s) => ({
      id: s.id,
      analysisId,
      url: s.url,
      title: s.title,
      sourceType: s.sourceType,
      status: 'fetched',
      reviewCount: s.reviewCount,
    })),
  )

  const reviewRows = DEMO_REVIEWS.map((r, i) => {
    const source = SOURCE_BY_KEY[r.source]
    const sentiment = sentimentFor(r.rating)
    return {
      id: `rev_demo_${i}`,
      analysisId,
      sourceId: source.id,
      author: r.author,
      rating: r.rating,
      text: r.text,
      language: 'en',
      reviewDate: new Date(now - r.daysAgo * DAY),
      sourceUrl: source.url,
      sentiment,
      sentimentScore: sentiment === 'negative' ? 0.85 : sentiment === 'positive' ? 0.8 : 0.55,
      sentimentReason: `Rated ${r.rating}/5`,
      dedupeHash: `demo_${i}`,
    }
  })
  await db.insert(reviews).values(reviewRows)

  const negativeCount = reviewRows.filter(
    (r) => r.sentiment === 'negative' || (r.sentiment === 'neutral' && (r.rating ?? 3) <= 3),
  ).length

  const issueRows = DEMO_ISSUES.map((issue, rank) => {
    const evidence = issue.reviewIndexes.map((i) => reviewRows[i]).filter(Boolean)
    const ages = evidence
      .map((r) => (now - r.reviewDate.getTime()) / DAY)
      .filter((n) => Number.isFinite(n))
    const avgAge = ages.length ? ages.reduce((a, b) => a + b, 0) / ages.length : null
    const breakdown = computeImpact({
      severity: issue.severity,
      evidenceCount: evidence.length,
      negativeReviewCount: negativeCount,
      avgAgeDays: avgAge,
    })
    return { issue, rank: rank + 1, evidence, breakdown }
  }).sort((a, b) => b.breakdown.impact - a.breakdown.impact)

  for (const { issue, rank, evidence, breakdown } of issueRows) {
    await db.insert(issues).values({
      id: issue.id,
      analysisId,
      label: issue.label,
      category: issue.category,
      summary: issue.summary,
      severity: issue.severity,
      impact: breakdown.impact,
      evidenceCount: evidence.length,
      breakdown,
      rank,
    })
    for (const review of evidence) {
      await db.insert(issueEvidence).values({
        issueId: issue.id,
        reviewId: review.id,
        quote: review.text,
      })
    }
    await db.insert(recommendations).values({
      id: newId('rec'),
      issueId: issue.id,
      ...issue.recommendation,
    })
    for (const [tone, content] of Object.entries(issue.replies)) {
      await db.insert(replyDrafts).values({
        id: newId('rep'),
        analysisId,
        issueId: issue.id,
        tone,
        content,
      })
    }
  }

  const counts = {
    positive: reviewRows.filter((r) => r.sentiment === 'positive').length,
    neutral: reviewRows.filter((r) => r.sentiment === 'neutral').length,
    negative: reviewRows.filter((r) => r.sentiment === 'negative').length,
  }
  const avgRating =
    Math.round(
      (reviewRows.reduce((a, r) => a + r.rating, 0) / reviewRows.length) * 10,
    ) / 10

  const stats = {
    reviewCount: reviewRows.length,
    sourceCount: DEMO_SOURCES.length,
    sourceTotal: DEMO_SOURCES.length,
    avgRating,
    negativeShare: Math.round((counts.negative / reviewRows.length) * 100),
    sentiment: counts,
    issues: issueRows.length,
    strengths: DEMO_STRENGTHS,
    budget: { searches: 2, maps: 1, scrapes: 5 },
    stoppedReason: 'review target reached',
    elapsedMs: 96_000,
  }

  const top = issueRows[0]
  await db
    .update(analyses)
    .set({
      status: 'ready',
      partial: false,
      summary: `${DEMO_BUSINESS.name} has ${reviewRows.length} reviews from ${DEMO_SOURCES.length} sources. ${issueRows.length} recurring issues were found; fix “${top.issue.label}” first (impact ${top.breakdown.impact}).`,
      stats,
      finishedAt: new Date(now),
    })
    .where(eq(analyses.id, analysisId))

  const events = [
    ['plan', 'done', 'Planning search queries'],
    ['search', 'done', 'Searched the web: 6 sources found'],
    ['map', 'done', 'Mapped the website: 12 pages found'],
    ['fetch', 'done', 'Fetched Google Maps reviews'],
    ['fetch', 'done', 'Fetched Foodpanda reviews'],
    ['extract', 'done', `Extracted ${reviewRows.length} reviews`],
    ['dedupe', 'done', `Kept ${reviewRows.length} unique reviews after dedupe`],
    ['sentiment', 'done', 'Read sentiment on every review'],
    ['cluster', 'done', `Grouped complaints into ${issueRows.length} issues`],
    ['recommend', 'done', 'Wrote a fix for every issue'],
    ['replies', 'done', 'Drafted owner replies'],
    ['done', 'done', 'Analysis ready'],
  ] as const

  for (const [i, [step, status, message]] of events.entries()) {
    await db.insert(analysisEvents).values({
      id: `evt_demo_${i}`,
      analysisId,
      step,
      status,
      message,
      createdAt: new Date(now - 96_000 + i * 7_000),
    })
  }

  return analysisId
}

export const demoStrengths = DEMO_STRENGTHS
