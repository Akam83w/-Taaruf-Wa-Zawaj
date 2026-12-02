import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import type { Infer } from "convex/values"
import {
  CHAT_REQUIRES_SUBSCRIPTION,
  DAY_MS,
  PLANS,
  fail,
  failure,
  getProfileByUser,
  isAdminUser,
  okOnly,
  requireUserId,
} from "./lib"

const planValidator = v.object({
  id: v.string(),
  label: v.string(),
  months: v.number(),
  priceIQD: v.number(),
})

export const getPaymentInfo = query({
  args: {},
  returns: v.object({
    chatRequiresSubscription: v.boolean(),
    plans: v.array(planValidator),
    qiCardNumber: v.union(v.string(), v.null()),
    qiCardHolder: v.union(v.string(), v.null()),
    qiQrUrl: v.string(),
  }),
  handler: async () => {
    return {
      chatRequiresSubscription: CHAT_REQUIRES_SUBSCRIPTION,
      plans: PLANS.map((p) => ({ ...p })),
      qiCardNumber: process.env.QI_CARD_NUMBER?.trim() || null,
      qiCardHolder: process.env.QI_CARD_HOLDER?.trim() || null,
      qiQrUrl: "https://m.banqi.qi.iq/shortlink/web/csb/t53lbh6g",
    }
  },
})

export const getStatus = query({
  args: {},
  returns: v.union(
    v.object({
      ok: v.literal(true),
      active: v.boolean(),
      expiresAt: v.union(v.number(), v.null()),
      hasPendingRequest: v.boolean(),
    }),
    failure,
  ),
  handler: async (ctx) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")

    const sub = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", me))
      .unique()
    const pending = await ctx.db
      .query("paymentRequests")
      .withIndex("by_user", (q) => q.eq("userId", me))
      .order("desc")
      .take(10)

    return {
      ok: true as const,
      active: !CHAT_REQUIRES_SUBSCRIPTION || (!!sub && sub.expiresAt > Date.now()),
      expiresAt: sub ? sub.expiresAt : null,
      hasPendingRequest: pending.some((p) => p.status === "pending"),
    }
  },
})

export const createRequest = mutation({
  args: {
    planId: v.string(),
    payerName: v.string(),
    reference: v.string(),
  },
  returns: okOnly,
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx)
    if (!me) return fail("UNAUTHENTICATED", "سجّل الدخول أولاً.")

    if (!PLANS.some((p) => p.id === args.planId)) {
      return fail("BAD_PLAN", "اختر باقة من القائمة.")
    }
    const payerName = args.payerName.trim()
    const reference = args.reference.trim()
    if (payerName.length < 2 || payerName.length > 60) {
      return fail("BAD_NAME", "اكتب اسم صاحب التحويل.")
    }
    if (reference.length < 3 || reference.length > 60) {
      return fail("BAD_REFERENCE", "اكتب رقم العملية أو آخر 4 أرقام من البطاقة.")
    }

    const recent = await ctx.db
      .query("paymentRequests")
      .withIndex("by_user", (q) => q.eq("userId", me))
      .order("desc")
      .take(10)
    if (recent.some((r) => r.status === "pending")) {
      return fail("PENDING_EXISTS", "عندك طلب قيد المراجعة، انتظر تأكيده.")
    }

    await ctx.db.insert("paymentRequests", {
      userId: me,
      planId: args.planId,
      payerName,
      reference,
      method: "qi_card",
      status: "pending",
    })
    return { ok: true as const }
  },
})

const pendingItem = v.object({
  requestId: v.id("paymentRequests"),
  email: v.string(),
  name: v.string(),
  planLabel: v.string(),
  priceIQD: v.number(),
  payerName: v.string(),
  reference: v.string(),
  createdAt: v.number(),
})

export const listPending = query({
  args: {},
  returns: v.union(
    v.object({ ok: v.literal(true), items: v.array(pendingItem) }),
    failure,
  ),
  handler: async (ctx) => {
    const me = await requireUserId(ctx)
    if (!me || !(await isAdminUser(ctx, me))) {
      return fail("FORBIDDEN", "هذه الصفحة للمشرف فقط.")
    }

    const pending = await ctx.db
      .query("paymentRequests")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .order("desc")
      .take(50)

    const items: Infer<typeof pendingItem>[] = []
    for (const r of pending) {
      const user = await ctx.db.get("users", r.userId)
      const profile = await getProfileByUser(ctx, r.userId)
      const plan = PLANS.find((p) => p.id === r.planId)
      items.push({
        requestId: r._id,
        email: user?.email ?? "",
        name: profile?.name ?? "",
        planLabel: plan?.label ?? r.planId,
        priceIQD: plan?.priceIQD ?? 0,
        payerName: r.payerName,
        reference: r.reference,
        createdAt: r._creationTime,
      })
    }
    return { ok: true as const, items }
  },
})

export const confirmRequest = mutation({
  args: { requestId: v.id("paymentRequests") },
  returns: okOnly,
  handler: async (ctx, { requestId }) => {
    const me = await requireUserId(ctx)
    if (!me || !(await isAdminUser(ctx, me))) {
      return fail("FORBIDDEN", "هذا الإجراء للمشرف فقط.")
    }

    const request = await ctx.db.get("paymentRequests", requestId)
    if (!request) return fail("NOT_FOUND", "الطلب غير موجود.")
    if (request.status !== "pending") {
      return fail("ALREADY_HANDLED", "هذا الطلب تمت معالجته.")
    }
    const plan = PLANS.find((p) => p.id === request.planId)
    if (!plan) return fail("BAD_PLAN", "الباقة غير معروفة.")

    const now = Date.now()
    const sub = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", request.userId))
      .unique()
    const base = sub && sub.expiresAt > now ? sub.expiresAt : now
    const expiresAt = base + plan.months * 30 * DAY_MS

    if (sub) {
      await ctx.db.patch("subscriptions", sub._id, { expiresAt })
    } else {
      await ctx.db.insert("subscriptions", { userId: request.userId, expiresAt })
    }
    await ctx.db.patch("paymentRequests", requestId, { status: "confirmed" })
    return { ok: true as const }
  },
})

export const rejectRequest = mutation({
  args: { requestId: v.id("paymentRequests") },
  returns: okOnly,
  handler: async (ctx, { requestId }) => {
    const me = await requireUserId(ctx)
    if (!me || !(await isAdminUser(ctx, me))) {
      return fail("FORBIDDEN", "هذا الإجراء للمشرف فقط.")
    }
    const request = await ctx.db.get("paymentRequests", requestId)
    if (!request) return fail("NOT_FOUND", "الطلب غير موجود.")
    if (request.status !== "pending") {
      return fail("ALREADY_HANDLED", "هذا الطلب تمت معالجته.")
    }
    await ctx.db.patch("paymentRequests", requestId, { status: "rejected" })
    return { ok: true as const }
  },
})
