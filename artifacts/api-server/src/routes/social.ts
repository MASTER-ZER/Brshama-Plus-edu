import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { db } from "@workspace/db";
import {
  postsTable, postLikesTable, postCommentsTable,
  chatConversationsTable, chatMessagesTable,
  blockedUsersTable, dailySnapsTable,
  communityPollsTable, pollVotesTable,
  usersTable,
} from "@workspace/db/schema";
import { eq, and, or, desc, not, inArray, sql, count } from "drizzle-orm";
import multer from "multer";
import fs from "fs";
import path from "path";

const SOCIAL_UPLOAD_DIR = "/tmp/uploads/social";
fs.mkdirSync(SOCIAL_UPLOAD_DIR, { recursive: true });

const socialStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(SOCIAL_UPLOAD_DIR, { recursive: true });
    cb(null, SOCIAL_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const socialUpload = multer({ storage: socialStorage, limits: { fileSize: 10 * 1024 * 1024 } });

const router = Router();

// POST /social/upload — upload image for posts or snaps
router.post("/upload", authenticate, socialUpload.single("image"), (req: any, res) => {
  if (!req.file) return res.status(400).json({ error: "No image uploaded" });
  const url = `/api/uploads/social/${req.file.filename}`;
  return res.json({ url });
});

// ── Helper: get blocked IDs for current user ──────────────────────────────────
async function getBlockedIds(userId: number): Promise<number[]> {
  const rows = await db
    .select({ id: blockedUsersTable.blockedId })
    .from(blockedUsersTable)
    .where(eq(blockedUsersTable.blockerId, userId));
  const blockedBy = await db
    .select({ id: blockedUsersTable.blockerId })
    .from(blockedUsersTable)
    .where(eq(blockedUsersTable.blockedId, userId));
  return [...new Set([...rows.map(r => r.id), ...blockedBy.map(r => r.id)])];
}

/* ═══════════════════════════════════════════════
   FEED / POSTS
═══════════════════════════════════════════════ */

// GET /social/feed — paginated list of posts
router.get("/feed", authenticate, async (req: any, res) => {
  try {
    const userId: number = req.user.id;
    const page = parseInt((req.query.page as string) || "1");
    const limit = 20;
    const offset = (page - 1) * limit;

    const blockedIds = await getBlockedIds(userId);

    const posts = await db
      .select({
        id: postsTable.id,
        content: postsTable.content,
        imageUrl: postsTable.imageUrl,
        createdAt: postsTable.createdAt,
        authorId: usersTable.id,
        authorName: usersTable.fullName,
        authorPhoto: usersTable.profilePhoto,
        authorGrade: usersTable.grade,
      })
      .from(postsTable)
      .innerJoin(usersTable, eq(postsTable.userId, usersTable.id))
      .where(
        and(
          eq(postsTable.isHidden, false),
          blockedIds.length > 0 ? not(inArray(postsTable.userId, blockedIds)) : undefined
        )
      )
      .orderBy(desc(postsTable.createdAt))
      .limit(limit)
      .offset(offset);

    // Attach like count + comment count + my-like
    const postIds = posts.map(p => p.id);
    let likeCounts: any[] = [];
    let commentCounts: any[] = [];
    let myLikes: any[] = [];

    if (postIds.length > 0) {
      likeCounts = await db
        .select({ postId: postLikesTable.postId, cnt: count() })
        .from(postLikesTable)
        .where(inArray(postLikesTable.postId, postIds))
        .groupBy(postLikesTable.postId);

      commentCounts = await db
        .select({ postId: postCommentsTable.postId, cnt: count() })
        .from(postCommentsTable)
        .where(and(inArray(postCommentsTable.postId, postIds), eq(postCommentsTable.isHidden, false)))
        .groupBy(postCommentsTable.postId);

      myLikes = await db
        .select({ postId: postLikesTable.postId })
        .from(postLikesTable)
        .where(and(inArray(postLikesTable.postId, postIds), eq(postLikesTable.userId, userId)));
    }

    const likeMap = Object.fromEntries(likeCounts.map(l => [l.postId, Number(l.cnt)]));
    const commentMap = Object.fromEntries(commentCounts.map(c => [c.postId, Number(c.cnt)]));
    const myLikeSet = new Set(myLikes.map(l => l.postId));

    const enriched = posts.map(p => ({
      ...p,
      likesCount: likeMap[p.id] || 0,
      commentsCount: commentMap[p.id] || 0,
      liked: myLikeSet.has(p.id),
    }));

    return res.json({ posts: enriched, page, hasMore: posts.length === limit });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /social/posts — create post
router.post("/posts", authenticate, async (req: any, res) => {
  try {
    const { content, imageUrl } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Content required" });

    const [post] = await db.insert(postsTable).values({
      userId: req.user.id,
      content: content.trim(),
      imageUrl: imageUrl || null,
    }).returning();

    return res.json({ post });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// DELETE /social/posts/:id
router.delete("/posts/:id", authenticate, async (req: any, res) => {
  try {
    const postId = parseInt(req.params.id);
    const post = await db.query.postsTable.findFirst({ where: eq(postsTable.id, postId) });
    if (!post) return res.status(404).json({ error: "Not found" });
    if (post.userId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    await db.delete(postsTable).where(eq(postsTable.id, postId));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /social/posts/:id/like — toggle like
router.post("/posts/:id/like", authenticate, async (req: any, res) => {
  try {
    const postId = parseInt(req.params.id);
    const userId: number = req.user.id;
    const existing = await db
      .select()
      .from(postLikesTable)
      .where(and(eq(postLikesTable.postId, postId), eq(postLikesTable.userId, userId)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(postLikesTable).where(and(eq(postLikesTable.postId, postId), eq(postLikesTable.userId, userId)));
      return res.json({ liked: false });
    } else {
      await db.insert(postLikesTable).values({ postId, userId });
      return res.json({ liked: true });
    }
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// GET /social/posts/:id/comments
router.get("/posts/:id/comments", authenticate, async (req: any, res) => {
  try {
    const postId = parseInt(req.params.id);
    const comments = await db
      .select({
        id: postCommentsTable.id,
        content: postCommentsTable.content,
        createdAt: postCommentsTable.createdAt,
        authorId: usersTable.id,
        authorName: usersTable.fullName,
        authorPhoto: usersTable.profilePhoto,
      })
      .from(postCommentsTable)
      .innerJoin(usersTable, eq(postCommentsTable.userId, usersTable.id))
      .where(and(eq(postCommentsTable.postId, postId), eq(postCommentsTable.isHidden, false)))
      .orderBy(postCommentsTable.createdAt);
    return res.json({ comments });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /social/posts/:id/comments
router.post("/posts/:id/comments", authenticate, async (req: any, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Content required" });
    const [comment] = await db.insert(postCommentsTable).values({
      postId,
      userId: req.user.id,
      content: content.trim(),
    }).returning();
    return res.json({ comment });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// DELETE /social/comments/:id
router.delete("/comments/:id", authenticate, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    const comment = await db.query.postCommentsTable.findFirst({ where: eq(postCommentsTable.id, id) });
    if (!comment) return res.status(404).json({ error: "Not found" });
    if (comment.userId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    await db.delete(postCommentsTable).where(eq(postCommentsTable.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

/* ═══════════════════════════════════════════════
   CHAT
═══════════════════════════════════════════════ */

// GET /social/chat/conversations
router.get("/chat/conversations", authenticate, async (req: any, res) => {
  try {
    const userId: number = req.user.id;
    const convos = await db
      .select()
      .from(chatConversationsTable)
      .where(
        and(
          or(eq(chatConversationsTable.user1Id, userId), eq(chatConversationsTable.user2Id, userId)),
          not(eq(chatConversationsTable.status, "rejected"))
        )
      )
      .orderBy(desc(chatConversationsTable.lastMessageAt));

    // Get other user info for each conversation
    const otherUserIds = convos.map(c => (c.user1Id === userId ? c.user2Id : c.user1Id));
    const users = otherUserIds.length > 0
      ? await db.select({ id: usersTable.id, fullName: usersTable.fullName, profilePhoto: usersTable.profilePhoto })
          .from(usersTable).where(inArray(usersTable.id, otherUserIds))
      : [];
    const userMap = Object.fromEntries(users.map(u => [u.id, u]));

    // Last message for each convo
    const lastMessages = convos.length > 0
      ? await db
          .select()
          .from(chatMessagesTable)
          .where(inArray(chatMessagesTable.conversationId, convos.map(c => c.id)))
          .orderBy(desc(chatMessagesTable.createdAt))
      : [];
    const lastMsgMap: Record<number, any> = {};
    for (const m of lastMessages) {
      if (!lastMsgMap[m.conversationId]) lastMsgMap[m.conversationId] = m;
    }

    const enriched = convos.map(c => ({
      ...c,
      otherUser: userMap[(c.user1Id === userId ? c.user2Id : c.user1Id)] || null,
      lastMessage: lastMsgMap[c.id] || null,
    }));

    return res.json({ conversations: enriched });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /social/chat/start — start or get conversation with user
router.post("/chat/start", authenticate, async (req: any, res) => {
  try {
    const myId: number = req.user.id;
    const { targetUserId } = req.body;
    if (!targetUserId || targetUserId === myId) return res.status(400).json({ error: "Invalid" });

    // Check block
    const blocked = await db
      .select()
      .from(blockedUsersTable)
      .where(
        or(
          and(eq(blockedUsersTable.blockerId, myId), eq(blockedUsersTable.blockedId, targetUserId)),
          and(eq(blockedUsersTable.blockerId, targetUserId), eq(blockedUsersTable.blockedId, myId))
        )
      ).limit(1);
    if (blocked.length > 0) return res.status(403).json({ error: "Blocked" });

    // Find existing
    const existing = await db
      .select()
      .from(chatConversationsTable)
      .where(
        or(
          and(eq(chatConversationsTable.user1Id, myId), eq(chatConversationsTable.user2Id, targetUserId)),
          and(eq(chatConversationsTable.user1Id, targetUserId), eq(chatConversationsTable.user2Id, myId))
        )
      ).limit(1);

    if (existing.length > 0) return res.json({ conversation: existing[0] });

    const [convo] = await db.insert(chatConversationsTable).values({
      user1Id: myId,
      user2Id: targetUserId,
      status: "pending",
      requestedBy: myId,
    }).returning();

    return res.json({ conversation: convo });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /social/chat/conversations/:id/accept
router.patch("/chat/conversations/:id/accept", authenticate, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(chatConversationsTable).set({ status: "accepted" }).where(eq(chatConversationsTable.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /social/chat/conversations/:id/reject
router.patch("/chat/conversations/:id/reject", authenticate, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(chatConversationsTable).set({ status: "rejected" }).where(eq(chatConversationsTable.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// GET /social/chat/conversations/:id/messages
router.get("/chat/conversations/:id/messages", authenticate, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    const msgs = await db
      .select({
        id: chatMessagesTable.id,
        content: chatMessagesTable.content,
        imageUrl: chatMessagesTable.imageUrl,
        senderId: chatMessagesTable.senderId,
        createdAt: chatMessagesTable.createdAt,
        readAt: chatMessagesTable.readAt,
      })
      .from(chatMessagesTable)
      .where(eq(chatMessagesTable.conversationId, id))
      .orderBy(chatMessagesTable.createdAt)
      .limit(100);
    return res.json({ messages: msgs });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /social/chat/conversations/:id/messages
router.post("/chat/conversations/:id/messages", authenticate, async (req: any, res) => {
  try {
    const conversationId = parseInt(req.params.id);
    const { content, imageUrl } = req.body;
    if (!content?.trim() && !imageUrl) return res.status(400).json({ error: "Empty message" });

    // Verify convo is accepted
    const convo = await db
      .select()
      .from(chatConversationsTable)
      .where(eq(chatConversationsTable.id, conversationId))
      .limit(1);
    if (!convo.length) return res.status(404).json({ error: "Not found" });
    const c = convo[0];
    if (c.status !== "accepted" && c.requestedBy !== req.user.id) {
      return res.status(403).json({ error: "Chat not accepted yet" });
    }

    const [msg] = await db.insert(chatMessagesTable).values({
      conversationId,
      senderId: req.user.id,
      content: content?.trim() || null,
      imageUrl: imageUrl || null,
    }).returning();

    await db.update(chatConversationsTable)
      .set({ lastMessageAt: new Date() })
      .where(eq(chatConversationsTable.id, conversationId));

    return res.json({ message: msg });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

/* ═══════════════════════════════════════════════
   BLOCKING
═══════════════════════════════════════════════ */

router.post("/block/:userId", authenticate, async (req: any, res) => {
  try {
    const blockerId: number = req.user.id;
    const blockedId = parseInt(req.params.userId);
    await db.insert(blockedUsersTable).values({ blockerId, blockedId });
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

router.delete("/block/:userId", authenticate, async (req: any, res) => {
  try {
    const blockerId: number = req.user.id;
    const blockedId = parseInt(req.params.userId);
    await db.delete(blockedUsersTable).where(
      and(eq(blockedUsersTable.blockerId, blockerId), eq(blockedUsersTable.blockedId, blockedId))
    );
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

/* ═══════════════════════════════════════════════
   DAILY SNAPS / STREAKS
═══════════════════════════════════════════════ */

router.get("/snaps", authenticate, async (req: any, res) => {
  try {
    const snaps = await db
      .select({
        id: dailySnapsTable.id,
        imageUrl: dailySnapsTable.imageUrl,
        caption: dailySnapsTable.caption,
        snapDate: dailySnapsTable.snapDate,
        streakDay: dailySnapsTable.streakDay,
        isPublic: dailySnapsTable.isPublic,
        createdAt: dailySnapsTable.createdAt,
        authorId: usersTable.id,
        authorName: usersTable.fullName,
        authorPhoto: usersTable.profilePhoto,
      })
      .from(dailySnapsTable)
      .innerJoin(usersTable, eq(dailySnapsTable.userId, usersTable.id))
      .where(eq(dailySnapsTable.isPublic, true))
      .orderBy(desc(dailySnapsTable.createdAt))
      .limit(50);
    return res.json({ snaps });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// GET /social/my-snap-status — did I snap today? and what's my streak?
router.get("/my-snap-status", authenticate, async (req: any, res) => {
  try {
    const userId: number = req.user.id;
    const today = new Date().toISOString().slice(0, 10);
    const todaySnap = await db
      .select()
      .from(dailySnapsTable)
      .where(and(eq(dailySnapsTable.userId, userId), eq(dailySnapsTable.snapDate, today)))
      .limit(1);
    const lastSnap = await db
      .select()
      .from(dailySnapsTable)
      .where(eq(dailySnapsTable.userId, userId))
      .orderBy(desc(dailySnapsTable.createdAt))
      .limit(1);
    const hasSnappedToday = todaySnap.length > 0;
    const currentStreak = lastSnap.length > 0 ? lastSnap[0].streakDay : 0;
    return res.json({ hasSnappedToday, currentStreak, todaySnap: hasSnappedToday ? todaySnap[0] : null });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/snaps", authenticate, async (req: any, res) => {
  try {
    const userId: number = req.user.id;
    const { imageUrl, caption, isPublic } = req.body;
    if (!imageUrl) return res.status(400).json({ error: "Image required" });

    const today = new Date().toISOString().slice(0, 10);

    // Check if already snapped today
    const todaySnap = await db
      .select()
      .from(dailySnapsTable)
      .where(and(eq(dailySnapsTable.userId, userId), eq(dailySnapsTable.snapDate, today)))
      .limit(1);
    if (todaySnap.length > 0) return res.status(400).json({ error: "Already snapped today" });

    // Get streak
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const lastSnap = await db
      .select()
      .from(dailySnapsTable)
      .where(eq(dailySnapsTable.userId, userId))
      .orderBy(desc(dailySnapsTable.createdAt))
      .limit(1);

    let streakDay = 1;
    if (lastSnap.length > 0 && lastSnap[0].snapDate === yesterday) {
      streakDay = lastSnap[0].streakDay + 1;
    }

    const [snap] = await db.insert(dailySnapsTable).values({
      userId,
      imageUrl,
      caption: caption || null,
      isPublic: isPublic !== false,
      streakDay,
      snapDate: today,
    }).returning();

    return res.json({ snap });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

/* ═══════════════════════════════════════════════
   COMMUNITY POLLS
═══════════════════════════════════════════════ */

router.get("/polls", authenticate, async (req: any, res) => {
  try {
    const userId: number = req.user.id;
    const polls = await db
      .select({
        id: communityPollsTable.id,
        question: communityPollsTable.question,
        options: communityPollsTable.options,
        createdAt: communityPollsTable.createdAt,
        authorId: usersTable.id,
        authorName: usersTable.fullName,
        authorPhoto: usersTable.profilePhoto,
      })
      .from(communityPollsTable)
      .innerJoin(usersTable, eq(communityPollsTable.userId, usersTable.id))
      .where(eq(communityPollsTable.isActive, true))
      .orderBy(desc(communityPollsTable.createdAt))
      .limit(20);

    // Attach vote counts + my vote
    const pollIds = polls.map(p => p.id);
    const votes = pollIds.length > 0
      ? await db.select().from(pollVotesTable).where(inArray(pollVotesTable.pollId, pollIds))
      : [];

    const enriched = polls.map(p => {
      const opts = JSON.parse(p.options) as string[];
      const pollVotes = votes.filter(v => v.pollId === p.id);
      const myVote = pollVotes.find(v => v.userId === userId);
      const counts = opts.map((_, i) => pollVotes.filter(v => v.optionIndex === i).length);
      return { ...p, options: opts, voteCounts: counts, myVote: myVote?.optionIndex ?? null, totalVotes: pollVotes.length };
    });

    return res.json({ polls: enriched });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/polls", authenticate, async (req: any, res) => {
  try {
    const { question, options } = req.body;
    if (!question || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ error: "Question and at least 2 options required" });
    }
    const [poll] = await db.insert(communityPollsTable).values({
      userId: req.user.id,
      question: question.trim(),
      options: JSON.stringify(options.map((o: string) => o.trim())),
    }).returning();
    return res.json({ poll });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/polls/:id/vote", authenticate, async (req: any, res) => {
  try {
    const pollId = parseInt(req.params.id);
    const userId: number = req.user.id;
    const { optionIndex } = req.body;

    const existing = await db
      .select()
      .from(pollVotesTable)
      .where(and(eq(pollVotesTable.pollId, pollId), eq(pollVotesTable.userId, userId)))
      .limit(1);
    if (existing.length > 0) {
      await db.update(pollVotesTable).set({ optionIndex }).where(eq(pollVotesTable.id, existing[0].id));
    } else {
      await db.insert(pollVotesTable).values({ pollId, userId, optionIndex });
    }
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

/* ═══════════════════════════════════════════════
   ADMIN: Moderation
═══════════════════════════════════════════════ */

function adminOnly(req: any, res: any, next: any) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Admin only" });
  next();
}

// GET /social/admin/feed — all posts (including hidden)
router.get("/admin/feed", authenticate, adminOnly, async (_req, res) => {
  try {
    const posts = await db
      .select({
        id: postsTable.id,
        content: postsTable.content,
        imageUrl: postsTable.imageUrl,
        isHidden: postsTable.isHidden,
        createdAt: postsTable.createdAt,
        authorId: usersTable.id,
        authorName: usersTable.fullName,
        authorPhoto: usersTable.profilePhoto,
      })
      .from(postsTable)
      .innerJoin(usersTable, eq(postsTable.userId, usersTable.id))
      .orderBy(desc(postsTable.createdAt))
      .limit(100);

    return res.json({ posts });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /social/admin/posts/:id/hide
router.patch("/admin/posts/:id/hide", authenticate, adminOnly, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(postsTable).set({ isHidden: true }).where(eq(postsTable.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /social/admin/posts/:id/unhide
router.patch("/admin/posts/:id/unhide", authenticate, adminOnly, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(postsTable).set({ isHidden: false }).where(eq(postsTable.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// DELETE /social/admin/posts/:id
router.delete("/admin/posts/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(postsTable).where(eq(postsTable.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

// GET /social/admin/snaps — all snaps
router.get("/admin/snaps", authenticate, adminOnly, async (_req, res) => {
  try {
    const snaps = await db
      .select({
        id: dailySnapsTable.id,
        imageUrl: dailySnapsTable.imageUrl,
        caption: dailySnapsTable.caption,
        snapDate: dailySnapsTable.snapDate,
        streakDay: dailySnapsTable.streakDay,
        isPublic: dailySnapsTable.isPublic,
        createdAt: dailySnapsTable.createdAt,
        authorId: usersTable.id,
        authorName: usersTable.fullName,
        authorPhoto: usersTable.profilePhoto,
      })
      .from(dailySnapsTable)
      .innerJoin(usersTable, eq(dailySnapsTable.userId, usersTable.id))
      .orderBy(desc(dailySnapsTable.createdAt))
      .limit(200);
    return res.json({ snaps });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
