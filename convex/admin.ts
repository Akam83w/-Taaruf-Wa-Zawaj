import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import type { Infer } from "convex/values"
import {
  fail,
  failure,
  getProfileByUser,
  isAdminUser,
  okOnly,
  requireUserId,
} from "./lib"

const reportItem = v.object({
  reportId: v.id("reports"),
  reportedUserId: v.id("users"),
  reportedName: v.string(),
  reportedSuspended: v.boolean(),
  reason: v.string(),
  details: v.string(),
  createdAt: v.number(),
})

export const listOpenReports = query({
  args: {},
  returns: v.union(
    v.object({ ok: v.literal(true), items: v.array(reportItem) }),
    failure,
  ),
  handler: async (ctx) => {
    const me = await requireUserId(ctx)
    if (!me || !(await isAdminUser(ctx, me))) {
      return fail("FORBIDDEN", "هذه الصفحة للمشرف فقط.")
    }

    const open = await ctx.db
      .query("reports")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .order("desc")
      .take(50)

    const items: Infer<typeof reportItem>[] = []
    for (const r of open) {
      const profile = await getProfileByUser(ctx, r.reportedId)
      items.push({
        reportId: r._id,
        reportedUserId: r.reportedId,
        reportedName: profile?.name ?? "غير معروف",
        reportedSuspended: !!profile?.suspended,
        reason: r.reason,
        details: r.details,
        createdAt: r._creationTime,
      })
    }
    return { ok: true as const, items }
  },
})

export const suspendUser = mutation({
  args: { reportId: v.id("reports") },
  returns: okOnly,
  handler: async (ctx, { reportId }) => {
    const me = await requireUserId(ctx)
    if (!me || !(await isAdminUser(ctx, me))) {
      return fail("FORBIDDEN", "هذا الإجراء للمشرف فقط.")
    }
    const report = await ctx.db.get("reports", reportId)
    if (!report) return fail("NOT_FOUND", "البلاغ غير موجود.")

    const profile = await getProfileByUser(ctx, report.reportedId)
    if (profile && !profile.suspended) {
      await ctx.db.patch("profiles", profile._id, { suspended: true })
    }
    await ctx.db.patch("reports", reportId, { status: "closed" })
    return { ok: true as const }
  },
})

export const dismissReport = mutation({
  args: { reportId: v.id("reports") },
  returns: okOnly,
  handler: async (ctx, { reportId }) => {
    const me = await requireUserId(ctx)
    if (!me || !(await isAdminUser(ctx, me))) {
      return fail("FORBIDDEN", "هذا الإجراء للمشرف فقط.")
    }
    const report = await ctx.db.get("reports", reportId)
    if (!report) return fail("NOT_FOUND", "البلاغ غير موجود.")
    await ctx.db.patch("reports", reportId, { status: "closed" })
    return { ok: true as const }
  },
})
