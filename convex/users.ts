import { query } from "./_generated/server"
import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import { isAdminUser } from "./lib"

export const currentLoggedInUser = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("users"),
      email: v.optional(v.string()),
      isAdmin: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) return null
    const user = await ctx.db.get("users", userId)
    if (!user) return null
    return {
      _id: user._id,
      email: user.email,
      isAdmin: await isAdminUser(ctx, userId),
    }
  },
})
