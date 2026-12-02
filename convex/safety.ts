import { mutation } from "./_generated/server"
import { v } from "convex/values"
import { REPORT_REASONS, fail, okOnly, requireUserId } from "./lib"

export const blockUser = mutation({
  args: { otherUserId: v.id("users") },
  returns: okOnly,
  handler: async (ctx, { otherUserId }) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")
    if (me === otherUserId) return fail("SELF", "ما تكدر تحظر نفسك.")

    const existing = await ctx.db
      .query("blocks")
      .withIndex("by_pair", (q) => q.eq("blockerId", me).eq("blockedId", otherUserId))
      .first()
    if (!existing) {
      await ctx.db.insert("blocks", { blockerId: me, blockedId: otherUserId })
    }
    return { ok: true as const }
  },
})

export const reportUser = mutation({
  args: {
    otherUserId: v.id("users"),
    reason: v.string(),
    details: v.string(),
  },
  returns: okOnly,
  handler: async (ctx, { otherUserId, reason, details }) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")
    if (me === otherUserId) return fail("SELF", "ما تكدر تبلّغ عن نفسك.")
    if (!REPORT_REASONS.includes(reason)) {
      return fail("BAD_REASON", "اختر سبب البلاغ من القائمة.")
    }
    const text = details.trim()
    if (text.length > 500) return fail("TOO_LONG", "التفاصيل طويلة جداً.")

    await ctx.db.insert("reports", {
      reporterId: me,
      reportedId: otherUserId,
      reason,
      details: text,
      status: "open",
    })

    // نحظر المُبلَّغ عنه تلقائياً لحماية المُبلِّغ
    const existing = await ctx.db
      .query("blocks")
      .withIndex("by_pair", (q) => q.eq("blockerId", me).eq("blockedId", otherUserId))
      .first()
    if (!existing) {
      await ctx.db.insert("blocks", { blockerId: me, blockedId: otherUserId })
    }
    return { ok: true as const }
  },
})
