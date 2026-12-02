import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import type { Infer } from "convex/values"
import {
  CHAT_REQUIRES_SUBSCRIPTION,
  blockedIds,
  fail,
  failure,
  getProfileByUser,
  hasActiveSubscription,
  isBlockedPair,
  orderPair,
  requireUserId,
} from "./lib"

const MAX_MESSAGE_LENGTH = 1000

export const startConversation = mutation({
  args: { otherUserId: v.id("users") },
  returns: v.union(
    v.object({ ok: v.literal(true), conversationId: v.id("conversations") }),
    failure,
  ),
  handler: async (ctx, { otherUserId }) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")
    if (me === otherUserId) return fail("SELF", "ما تكدر تحادث نفسك.")

    const myProfile = await getProfileByUser(ctx, me)
    const otherProfile = await getProfileByUser(ctx, otherUserId)
    if (!myProfile) return fail("NO_PROFILE", "أكمل ملفك الشخصي أولاً.")
    if (!otherProfile) return fail("NOT_FOUND", "هذا المستخدم غير موجود.")
    if (myProfile.suspended || otherProfile.suspended) {
      return fail("SUSPENDED", "لا يمكن بدء المحادثة.")
    }
    if (myProfile.gender === otherProfile.gender) {
      return fail("NOT_ALLOWED", "لا يمكن بدء هذه المحادثة.")
    }
    if (!(await hasActiveSubscription(ctx, me))) {
      return fail("SUBSCRIPTION_REQUIRED", "المحادثة تحتاج اشتراكاً فعالاً.")
    }
    if (await isBlockedPair(ctx, me, otherUserId)) {
      return fail("BLOCKED", "لا يمكن بدء المحادثة.")
    }

    const { low, high } = orderPair(me, otherUserId)
    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_pair", (q) => q.eq("userLow", low).eq("userHigh", high))
      .unique()
    if (existing) {
      if (!existing.initiatorId) await ctx.db.patch("conversations", existing._id, { initiatorId: me })
      return { ok: true as const, conversationId: existing._id }
    }

    const nameLow = low === me ? myProfile.name : otherProfile.name
    const nameHigh = high === me ? myProfile.name : otherProfile.name
    const conversationId = await ctx.db.insert("conversations", {
      userLow: low,
      userHigh: high,
      initiatorId: me,
      nameLow,
      nameHigh,
      lastMessageAt: Date.now(),
      lastMessagePreview: "",
    })
    return { ok: true as const, conversationId }
  },
})

const conversationItem = v.object({
  conversationId: v.id("conversations"),
  otherName: v.string(),
  lastMessagePreview: v.string(),
  lastMessageAt: v.number(),
  locked: v.boolean(),
})

export const listMine = query({
  args: {},
  returns: v.union(
    v.object({ ok: v.literal(true), items: v.array(conversationItem) }),
    failure,
  ),
  handler: async (ctx) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")

    const asLow = await ctx.db
      .query("conversations")
      .withIndex("by_low", (q) => q.eq("userLow", me))
      .order("desc")
      .take(50)
    const asHigh = await ctx.db
      .query("conversations")
      .withIndex("by_high", (q) => q.eq("userHigh", me))
      .order("desc")
      .take(50)

    const blocked = await blockedIds(ctx, me)
    const items: Infer<typeof conversationItem>[] = []
    for (const c of asLow) {
      if (blocked.has(c.userHigh)) continue
      const active = c.initiatorId
        ? await hasActiveSubscription(ctx, c.initiatorId)
        : (await hasActiveSubscription(ctx, c.userLow)) && (await hasActiveSubscription(ctx, c.userHigh))
      const locked = CHAT_REQUIRES_SUBSCRIPTION && !active
      items.push({ conversationId: c._id, otherName: c.nameHigh, lastMessagePreview: locked ? "" : c.lastMessagePreview, lastMessageAt: c.lastMessageAt, locked })
    }
    for (const c of asHigh) {
      if (blocked.has(c.userLow)) continue
      const active = c.initiatorId
        ? await hasActiveSubscription(ctx, c.initiatorId)
        : (await hasActiveSubscription(ctx, c.userLow)) && (await hasActiveSubscription(ctx, c.userHigh))
      const locked = CHAT_REQUIRES_SUBSCRIPTION && !active
      items.push({ conversationId: c._id, otherName: c.nameLow, lastMessagePreview: locked ? "" : c.lastMessagePreview, lastMessageAt: c.lastMessageAt, locked })
    }

    items.sort((a, b) => b.lastMessageAt - a.lastMessageAt)
    return { ok: true as const, items }
  },
})

const messageItem = v.object({
  id: v.id("messages"),
  mine: v.boolean(),
  text: v.string(),
  at: v.number(),
})

export const getConversation = query({
  args: { conversationId: v.id("conversations") },
  returns: v.union(
    v.object({
      ok: v.literal(true),
      otherUserId: v.id("users"),
      otherName: v.string(),
      messages: v.array(messageItem),
    }),
    failure,
  ),
  handler: async (ctx, { conversationId }) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")

    const conversation = await ctx.db.get("conversations", conversationId)
    if (!conversation) return fail("NOT_FOUND", "المحادثة غير موجودة.")
    const isLow = conversation.userLow === me
    const isHigh = conversation.userHigh === me
    if (!isLow && !isHigh) return fail("NOT_FOUND", "المحادثة غير موجودة.")

    const otherUserId = isLow ? conversation.userHigh : conversation.userLow
    const otherName = isLow ? conversation.nameHigh : conversation.nameLow

    if (await isBlockedPair(ctx, me, otherUserId)) {
      return fail("BLOCKED", "هذه المحادثة غير متاحة.")
    }
    const subscriptionActive = conversation.initiatorId
      ? await hasActiveSubscription(ctx, conversation.initiatorId)
      : (await hasActiveSubscription(ctx, conversation.userLow)) && (await hasActiveSubscription(ctx, conversation.userHigh))
    if (CHAT_REQUIRES_SUBSCRIPTION && !subscriptionActive) {
      return fail("SUBSCRIPTION_REQUIRED", "انتهى اشتراك صاحب بدء المحادثة، لذلك توقفت المحادثة للطرفين. جدّد الاشتراك لبدء محادثات جديدة.")
    }

    // عرض محدود عمداً: آخر 200 رسالة
    const recent = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .order("desc")
      .take(200)

    const messages = recent.reverse().map((m) => ({
      id: m._id,
      mine: m.senderId === me,
      text: m.text,
      at: m._creationTime,
    }))

    return { ok: true as const, otherUserId, otherName, messages }
  },
})

export const getOtherProfile = query({
  args: { conversationId: v.id("conversations") },
  returns: v.union(
    v.object({
      name: v.string(),
      age: v.number(),
      city: v.string(),
      avatarUrl: v.union(v.null(), v.string()),
      education: v.union(v.null(), v.string()),
      job: v.union(v.null(), v.string()),
      goal: v.union(v.null(), v.string()),
      interests: v.array(v.string()),
      bio: v.union(v.null(), v.string()),
    }),
    failure,
  ),
  handler: async (ctx, { conversationId }) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")
    const conversation = await ctx.db.get("conversations", conversationId)
    if (!conversation) return fail("NOT_FOUND", "المحادثة غير موجودة.")
    const isLow = conversation.userLow === me
    const isHigh = conversation.userHigh === me
    if (!isLow && !isHigh) return fail("NOT_FOUND", "الملف غير متاح.")
    const otherUserId = isLow ? conversation.userHigh : conversation.userLow
    if (await isBlockedPair(ctx, me, otherUserId)) return fail("BLOCKED", "الملف غير متاح.")
    const profile = await getProfileByUser(ctx, otherUserId)
    if (!profile || profile.suspended) return fail("NOT_FOUND", "الملف غير متاح.")
    const avatarUrl = profile.avatarStorageId ? await ctx.storage.getUrl(profile.avatarStorageId) : null
    return {
      name: profile.name,
      age: profile.age,
      city: profile.city,
      avatarUrl,
      education: profile.showEducation === true ? profile.education : null,
      job: profile.showJob === true ? profile.job : null,
      goal: profile.showGoal === true ? (profile.goal === "marriage" ? "زواج" : "تعارف") : null,
      interests: profile.showInterests === true ? profile.interests : [],
      bio: profile.showBio === true ? profile.bio : null,
    }
  },
})

export const sendMessage = mutation({
  args: { conversationId: v.id("conversations"), text: v.string() },
  returns: v.union(v.object({ ok: v.literal(true) }), failure),
  handler: async (ctx, { conversationId, text }) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")

    const value = text.trim()
    if (!value) return fail("EMPTY", "اكتب رسالة أولاً.")
    if (value.length > MAX_MESSAGE_LENGTH) {
      return fail("TOO_LONG", "الرسالة طويلة جداً.")
    }

    const conversation = await ctx.db.get("conversations", conversationId)
    if (!conversation) return fail("NOT_FOUND", "المحادثة غير موجودة.")
    const isLow = conversation.userLow === me
    const isHigh = conversation.userHigh === me
    if (!isLow && !isHigh) return fail("NOT_FOUND", "المحادثة غير موجودة.")

    const otherUserId = isLow ? conversation.userHigh : conversation.userLow

    const myProfile = await getProfileByUser(ctx, me)
    if (!myProfile || myProfile.suspended) {
      return fail("SUSPENDED", "لا يمكنك إرسال رسائل.")
    }
    if (await isBlockedPair(ctx, me, otherUserId)) {
      return fail("BLOCKED", "لا يمكن إرسال الرسالة.")
    }
    const subscriptionActive = conversation.initiatorId
      ? await hasActiveSubscription(ctx, conversation.initiatorId)
      : (await hasActiveSubscription(ctx, conversation.userLow)) && (await hasActiveSubscription(ctx, conversation.userHigh))
    if (CHAT_REQUIRES_SUBSCRIPTION && !subscriptionActive) {
      return fail("SUBSCRIPTION_REQUIRED", "انتهى اشتراك صاحب بدء المحادثة، وتوقفت المحادثة للطرفين.")
    }

    await ctx.db.insert("messages", { conversationId, senderId: me, text: value })
    await ctx.db.patch("conversations", conversationId, {
      lastMessageAt: Date.now(),
      lastMessagePreview: value.slice(0, 60),
    })
    return { ok: true as const }
  },
})
