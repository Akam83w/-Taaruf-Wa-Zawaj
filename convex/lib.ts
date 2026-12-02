import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import type { Doc, Id } from "./_generated/dataModel"
import type { MutationCtx, QueryCtx } from "./_generated/server"

type Ctx = QueryCtx | MutationCtx

export const CITIES = [
  "الموصل",
  "بغداد",
  "أربيل",
  "دهوك",
  "كركوك",
  "السليمانية",
  "البصرة",
  "النجف",
  "كربلاء",
  "مدينة عراقية أخرى",
]

export const EDUCATION = [
  "ابتدائية",
  "متوسطة",
  "إعدادية",
  "دبلوم",
  "بكالوريوس",
  "دراسات عليا",
]

export const INTERESTS = [
  "قراءة",
  "رياضة",
  "سفر",
  "طبخ",
  "تقنية",
  "دين",
  "فن",
  "عائلة",
]

export const REPORT_REASONS = [
  "إساءة أو تحرش",
  "حساب وهمي",
  "طلب مال أو احتيال",
  "محتوى غير لائق",
  "سبب آخر",
]

// المحادثة مدفوعة. غيّر القيمة إلى false لجعلها مجانية مؤقتاً.
export const CHAT_REQUIRES_SUBSCRIPTION = true

export const DAY_MS = 24 * 60 * 60 * 1000

// الأسعار بالدينار العراقي، قابلة للتعديل.
export const PLANS = [
  { id: "m1", label: "شهر واحد", months: 1, priceIQD: 15000 },
  { id: "m3", label: "3 أشهر", months: 3, priceIQD: 36000 },
]

export const genderValidator = v.union(v.literal("male"), v.literal("female"))
export const goalValidator = v.union(
  v.literal("marriage"),
  v.literal("acquaintance"),
)

export const failure = v.object({
  ok: v.literal(false),
  code: v.string(),
  message: v.string(),
})

export const okOnly = v.union(v.object({ ok: v.literal(true) }), failure)

export function fail(code: string, message: string) {
  return { ok: false as const, code, message }
}

export const profileFields = {
  userId: v.id("users"),
  name: v.string(),
  gender: genderValidator,
  age: v.number(),
  city: v.string(),
  education: v.string(),
  job: v.string(),
  goal: goalValidator,
  interests: v.array(v.string()),
  bio: v.string(),
  minAge: v.number(),
  maxAge: v.number(),
  sameCityOnly: v.boolean(),
  suspended: v.optional(v.boolean()),
  avatarStorageId: v.optional(v.id("_storage")),
  showInterests: v.optional(v.boolean()),
  showBio: v.optional(v.boolean()),
  showJob: v.optional(v.boolean()),
  showEducation: v.optional(v.boolean()),
  showGoal: v.optional(v.boolean()),
}

export async function requireUserId(ctx: Ctx): Promise<Id<"users"> | null> {
  return await getAuthUserId(ctx)
}

export async function getProfileByUser(
  ctx: Ctx,
  userId: Id<"users">,
): Promise<Doc<"profiles"> | null> {
  return await ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique()
}

export async function hasActiveSubscription(
  ctx: Ctx,
  userId: Id<"users">,
): Promise<boolean> {
  if (!CHAT_REQUIRES_SUBSCRIPTION) return true
  const sub = await ctx.db
    .query("subscriptions")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique()
  return !!sub && sub.expiresAt > Date.now()
}

export async function isAdminUser(ctx: Ctx, userId: Id<"users">): Promise<boolean> {
  const user = await ctx.db.get("users", userId)
  const email = user?.email?.toLowerCase()
  if (!email) return false
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  return admins.includes(email)
}

export async function blockedIds(
  ctx: Ctx,
  me: Id<"users">,
): Promise<Set<Id<"users">>> {
  const mine = await ctx.db
    .query("blocks")
    .withIndex("by_pair", (q) => q.eq("blockerId", me))
    .take(500)
  const against = await ctx.db
    .query("blocks")
    .withIndex("by_blocked", (q) => q.eq("blockedId", me))
    .take(500)
  const set = new Set<Id<"users">>()
  for (const b of mine) set.add(b.blockedId)
  for (const b of against) set.add(b.blockerId)
  return set
}

export async function isBlockedPair(
  ctx: Ctx,
  a: Id<"users">,
  b: Id<"users">,
): Promise<boolean> {
  const first = await ctx.db
    .query("blocks")
    .withIndex("by_pair", (q) => q.eq("blockerId", a).eq("blockedId", b))
    .first()
  if (first) return true
  const second = await ctx.db
    .query("blocks")
    .withIndex("by_pair", (q) => q.eq("blockerId", b).eq("blockedId", a))
    .first()
  return !!second
}

export function orderPair(
  a: Id<"users">,
  b: Id<"users">,
): { low: Id<"users">; high: Id<"users"> } {
  return String(a) < String(b) ? { low: a, high: b } : { low: b, high: a }
}

export function scoreMatch(
  me: Doc<"profiles">,
  other: Doc<"profiles">,
): { score: number; reasons: string[] } | null {
  if (me.gender === other.gender) return null
  if (other.age < me.minAge || other.age > me.maxAge) return null
  if (me.age < other.minAge || me.age > other.maxAge) return null
  const sameCity = me.city === other.city
  if (me.sameCityOnly && !sameCity) return null
  if (other.sameCityOnly && !sameCity) return null

  let score = 40
  const reasons: string[] = []

  if (me.showGoal === true && other.showGoal === true && me.goal === other.goal) {
    score += 20
    reasons.push(me.goal === "marriage" ? "نفس الهدف: زواج" : "نفس الهدف: تعارف")
  }
  if (sameCity) {
    score += 15
    reasons.push(`من نفس المدينة (${me.city})`)
  }

  const eduDistance = Math.abs(
    EDUCATION.indexOf(me.education) - EDUCATION.indexOf(other.education),
  )
  if (eduDistance === 0) {
    score += 10
    reasons.push("نفس المستوى الدراسي")
  } else if (eduDistance === 1) {
    score += 6
    reasons.push("مستوى دراسي متقارب")
  }

  const shared = other.showInterests === true && me.showInterests === true
    ? other.interests.filter((i) => me.interests.includes(i))
    : []
  if (shared.length > 0) {
    score += Math.min(shared.length, 3) * 5
    reasons.push(`اهتمامات مشتركة: ${shared.join("، ")}`)
  }

  return { score: Math.min(score, 100), reasons }
}
