import { internalMutation, internalQuery, mutation, query } from "./_generated/server"
import { v } from "convex/values"
import type { Infer } from "convex/values"
import {
  CITIES,
  EDUCATION,
  INTERESTS,
  blockedIds,
  fail,
  failure,
  genderValidator,
  getProfileByUser,
  goalValidator,
  okOnly,
  profileFields,
  requireUserId,
  scoreMatch,
} from "./lib"

const myProfileValidator = v.object({
  _id: v.id("profiles"),
  _creationTime: v.number(),
  ...profileFields,
  avatarUrl: v.union(v.null(), v.string()),
})

export const generateAvatarUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx)
    if (!userId) throw new Error("سجّل الدخول أولاً.")
    return await ctx.storage.generateUploadUrl()
  },
})

export const saveMyAvatar = mutation({
  args: { storageId: v.id("_storage") },
  returns: okOnly,
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx)
    if (!userId) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")
    const metadata = await ctx.storage.getMetadata(args.storageId)
    if (!metadata || !metadata.contentType?.startsWith("image/")) {
      return fail("INVALID_IMAGE", "الملف المرفوع مو صورة صالحة.")
    }
    const profile = await getProfileByUser(ctx, userId)
    if (!profile) return fail("NO_PROFILE", "ما لكيت ملفك الشخصي.")
    const previousStorageId = profile.avatarStorageId
    await ctx.db.patch("profiles", profile._id, { avatarStorageId: args.storageId })
    if (previousStorageId && previousStorageId !== args.storageId) {
      await ctx.storage.delete(previousStorageId)
    }
    return { ok: true as const }
  },
})

export const getMine = query({
  args: {},
  returns: v.union(v.null(), myProfileValidator),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx)
    if (!userId) return null
    const profile = await getProfileByUser(ctx, userId)
    if (!profile) return null
    const avatarUrl = profile.avatarStorageId
      ? await ctx.storage.getUrl(profile.avatarStorageId)
      : null
    return { ...profile, avatarUrl }
  },
})

export const upsertMine = mutation({
  args: {
    name: v.string(),
    gender: genderValidator,
    age: v.number(),
    city: v.string(),
    education: v.string(),
    job: v.string(),
    goal: goalValidator,
    interests: v.array(v.string()),
    bio: v.string(),
    showInterests: v.optional(v.boolean()),
    showBio: v.optional(v.boolean()),
    showJob: v.optional(v.boolean()),
    showEducation: v.optional(v.boolean()),
    showGoal: v.optional(v.boolean()),
    minAge: v.number(),
    maxAge: v.number(),
    sameCityOnly: v.boolean(),
    confirmed: v.boolean(),
  },
  returns: okOnly,
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx)
    if (!userId) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")

    const name = args.name.trim()
    const job = args.job.trim() || "غير محدد"
    const bio = args.bio.trim()

    if (!args.confirmed) {
      return fail("NOT_CONFIRMED", "لازم تؤكد أنك مقيم في العراق وعمرك 18 فأكثر.")
    }
    if (name.length < 1 || name.length > 30) {
      return fail("BAD_NAME", "الاسم لازم يكون بين 1 و30 حرف.")
    }
    if (!Number.isInteger(args.age) || args.age < 18 || args.age > 70) {
      return fail("BAD_AGE", "العمر لازم يكون بين 18 و70.")
    }
    if (!CITIES.includes(args.city)) return fail("BAD_CITY", "اختر مدينة من القائمة.")
    if (!EDUCATION.includes(args.education)) {
      return fail("BAD_EDUCATION", "اختر المستوى الدراسي من القائمة.")
    }
    if (
      !Number.isInteger(args.minAge) ||
      !Number.isInteger(args.maxAge) ||
      args.minAge < 18 ||
      args.maxAge < args.minAge ||
      args.maxAge > 80
    ) {
      return fail("BAD_RANGE", "نطاق العمر المطلوب غير صحيح.")
    }
    if (job.length > 40) return fail("BAD_JOB", "العمل طويل جداً.")
    if (bio.length > 300) return fail("BAD_BIO", "النبذة لازم تكون أقل من 300 حرف.")

    const interests = Array.from(new Set(args.interests)).filter((i) =>
      INTERESTS.includes(i),
    )

    const existing = await getProfileByUser(ctx, userId)
    const values = {
      name,
      age: args.age,
      city: args.city,
      education: args.education,
      job,
      goal: args.goal,
      interests,
      bio,
      showInterests: args.showInterests ?? false,
      showBio: args.showBio ?? false,
      showJob: args.showJob ?? false,
      showEducation: args.showEducation ?? false,
      showGoal: args.showGoal ?? false,
      minAge: args.minAge,
      maxAge: args.maxAge,
      sameCityOnly: args.sameCityOnly,
    }

    if (existing) {
      await ctx.db.patch("profiles", existing._id, values)
    } else {
      await ctx.db.insert("profiles", { userId, gender: args.gender, ...values })
    }
    return { ok: true as const }
  },
})

const matchValidator = v.object({
  userId: v.id("users"),
  name: v.string(),
  age: v.number(),
  city: v.string(),
  education: v.string(),
  job: v.string(),
  goal: goalValidator,
  goalHidden: v.optional(v.boolean()),
  interests: v.array(v.string()),
  bio: v.string(),
  score: v.number(),
  reasons: v.array(v.string()),
})

export const discover = query({
  args: {},
  returns: v.union(
    v.object({ ok: v.literal(true), matches: v.array(matchValidator) }),
    failure,
  ),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx)
    if (!userId) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")

    const me = await getProfileByUser(ctx, userId)
    if (!me) return fail("NO_PROFILE", "أكمل ملفك الشخصي أولاً.")
    if (me.suspended) return fail("SUSPENDED", "حسابك موقوف.")

    const opposite = me.gender === "male" ? "female" : "male"
    const candidates = await ctx.db
      .query("profiles")
      .withIndex("by_gender", (q) => q.eq("gender", opposite))
      .take(300)

    const blocked = await blockedIds(ctx, userId)
    const matches: Infer<typeof matchValidator>[] = []
    for (const other of candidates) {
      if (other.suspended || other.userId === userId || blocked.has(other.userId)) continue
      const result = scoreMatch(me, other)
      if (!result) continue
      matches.push({
        userId: other.userId,
        name: other.name,
        age: other.age,
        city: other.city,
        education: other.showEducation === true ? other.education : "غير معروض",
        job: other.showJob === true ? other.job : "غير معروض",
        goal: other.showGoal === true ? other.goal : "marriage",
        goalHidden: other.showGoal !== true,
        interests: other.showInterests === true ? other.interests : [],
        bio: other.showBio === true ? other.bio : "غير معروض",
        score: result.score,
        reasons: result.reasons,
      })
    }
    matches.sort((a, b) => b.score - a.score)
    return { ok: true as const, matches: matches.slice(0, 50) }
  },
})
