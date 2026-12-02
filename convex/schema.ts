import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"
import { authTables } from "@convex-dev/auth/server"
import { profileFields } from "./lib"

export default defineSchema({
  ...authTables,

  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: v.optional(v.string()),
  }).index("email", ["email"]),

  profiles: defineTable(profileFields)
    .index("by_user", ["userId"])
    .index("by_gender", ["gender"]),

  conversations: defineTable({
    userLow: v.id("users"),
    userHigh: v.id("users"),
    initiatorId: v.optional(v.id("users")),
    nameLow: v.string(),
    nameHigh: v.string(),
    lastMessageAt: v.number(),
    lastMessagePreview: v.string(),
  })
    .index("by_pair", ["userLow", "userHigh"])
    .index("by_low", ["userLow", "lastMessageAt"])
    .index("by_high", ["userHigh", "lastMessageAt"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    text: v.string(),
  }).index("by_conversation", ["conversationId"]),

  blocks: defineTable({
    blockerId: v.id("users"),
    blockedId: v.id("users"),
  })
    .index("by_pair", ["blockerId", "blockedId"])
    .index("by_blocked", ["blockedId"]),

  reports: defineTable({
    reporterId: v.id("users"),
    reportedId: v.id("users"),
    reason: v.string(),
    details: v.string(),
    status: v.union(v.literal("open"), v.literal("closed")),
  }).index("by_status", ["status"]),

  subscriptions: defineTable({
    userId: v.id("users"),
    expiresAt: v.number(),
  }).index("by_user", ["userId"]),

  paymentRequests: defineTable({
    userId: v.id("users"),
    planId: v.string(),
    payerName: v.string(),
    reference: v.string(),
    method: v.literal("qi_card"),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("rejected"),
    ),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),
})
