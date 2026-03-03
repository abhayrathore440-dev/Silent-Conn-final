import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { pool } from "./db";
import { authMiddleware, generateToken, hashPassword, verifyPassword } from "./auth";
import type { AuthenticatedRequest } from "./auth";

function geohashNeighbors(geohash: string): string[] {
  const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
  const NEIGHBOR = {
    right: { even: "bc01fg45telecom89telecom", odd: "p0r21436x8zb9telecom56telecomh7" },
    left: { even: "238967debc01telecom45fg", odd: "14telecom3telecom7telecomr6x8z" },
    top: { even: "p0r21436x8zb9telecom56telecomh7", odd: "bc01fg45telecom89telecom" },
    bottom: { even: "14telecom3telecom7telecomr6x8z", odd: "238967debc01telecom45fg" },
  };
  const BORDER = {
    right: { even: "bcfguvyz", odd: "prxz" },
    left: { even: "0145hjnp", odd: "028b" },
    top: { even: "prxz", odd: "bcfguvyz" },
    bottom: { even: "028b", odd: "0145hjnp" },
  };

  function neighborHash(hash: string, direction: keyof typeof NEIGHBOR): string {
    const last = hash[hash.length - 1];
    const type: "even" | "odd" = hash.length % 2 === 0 ? "even" : "odd";
    const base = hash.slice(0, hash.length - 1);
    if (
      (BORDER as any)[direction][type].indexOf(last) !== -1 &&
      base.length > 0
    ) {
      neighborHash(base, direction);
    }
    return neighborHash(base, direction) + BASE32[(NEIGHBOR as any)[direction][type].indexOf(last)];
  }

  try {
    const neighbors: string[] = [];
    const precision = geohash.length;
    if (precision < 2) return [geohash];
    const prefix = geohash.slice(0, precision - 1);
    const lastChar = geohash[precision - 1];
    const idx = BASE32.indexOf(lastChar);
    if (idx === -1) return [geohash];
    const allChars = BASE32.split("");
    for (let i = 0; i < allChars.length; i++) {
      neighbors.push(prefix + allChars[i]);
    }
    neighbors.push(geohash);
    return neighbors.slice(0, 9);
  } catch {
    return [geohash];
  }
}

function getNeighboringGeohashes(geohash: string): string[] {
  const precision = geohash.length;
  const prefix = geohash.slice(0, Math.max(1, precision - 1));
  const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
  const result = new Set<string>([geohash]);
  for (const c of BASE32) {
    result.add(prefix + c);
  }
  return Array.from(result);
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dphi = ((lat2 - lat1) * Math.PI) / 180;
  const dlambda = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dphi / 2) * Math.sin(dphi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dlambda / 2) * Math.sin(dlambda / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function encodeGeohash(lat: number, lng: number, precision = 6): string {
  const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
  let minLat = -90, maxLat = 90, minLng = -180, maxLng = 180;
  let hash = "";
  let bits = 0, bitsTotal = 0, hashValue = 0;
  let isEven = true;
  while (hash.length < precision) {
    let mid: number;
    if (isEven) {
      mid = (minLng + maxLng) / 2;
      if (lng > mid) { hashValue = (hashValue << 1) + 1; minLng = mid; }
      else { hashValue = hashValue << 1; maxLng = mid; }
    } else {
      mid = (minLat + maxLat) / 2;
      if (lat > mid) { hashValue = (hashValue << 1) + 1; minLat = mid; }
      else { hashValue = hashValue << 1; maxLat = mid; }
    }
    isEven = !isEven;
    bits++;
    if (bits === 5) {
      hash += BASE32[hashValue];
      bits = 0; hashValue = 0;
    }
    bitsTotal++;
  }
  return hash;
}

// Rate limit store (in-memory)
const likesRateLimit = new Map<string, { count: number; resetAt: number }>();

function checkLikeRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = likesRateLimit.get(userId);
  if (!entry || entry.resetAt < now) {
    likesRateLimit.set(userId, { count: 1, resetAt: now + 3600000 });
    return true;
  }
  if (entry.count >= 3) return false;
  entry.count++;
  return true;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // ---------- AUTH ROUTES ----------

  app.post("/api/auth/register", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRx.test(email)) {
      return res.status(400).json({ error: "Invalid email address" });
    }
    try {
      const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: "Email already registered" });
      }
      const passwordHash = hashPassword(password);
      const userRes = await pool.query(
        "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, onboarding_complete",
        [email.toLowerCase(), passwordHash]
      );
      const user = userRes.rows[0];
      const token = generateToken();
      const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000);
      await pool.query(
        "INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)",
        [user.id, token, expiresAt]
      );
      return res.json({ token, user });
    } catch (err) {
      console.error("Register error:", err);
      return res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }
    try {
      const result = await pool.query(
        "SELECT id, email, password_hash, name, onboarding_complete FROM users WHERE email = $1",
        [email.toLowerCase()]
      );
      if (result.rows.length === 0) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      const user = result.rows[0];
      if (!verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      const token = generateToken();
      const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000);
      await pool.query(
        "INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)",
        [user.id, token, expiresAt]
      );
      return res.json({
        token,
        user: { id: user.id, email: user.email, name: user.name, onboarding_complete: user.onboarding_complete }
      });
    } catch (err) {
      console.error("Login error:", err);
      return res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const token = req.headers["authorization"]?.replace("Bearer ", "");
    await pool.query("DELETE FROM sessions WHERE token = $1", [token]);
    return res.json({ success: true });
  });

  app.get("/api/auth/me", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    try {
      const result = await pool.query(
        "SELECT id, email, name, age, gender, situation_tags, photo_url, bio, onboarding_complete, cross_path_alert, theme FROM users WHERE id = $1",
        [req.userId]
      );
      if (result.rows.length === 0) return res.status(404).json({ error: "User not found" });
      return res.json(result.rows[0]);
    } catch (err) {
      return res.status(500).json({ error: "Failed to get user" });
    }
  });

  // ---------- ONBOARDING ----------

  app.put("/api/profile", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const { name, age, gender, situation_tags, bio, photo_url, cross_path_alert, theme, onboarding_complete } = req.body;
    try {
      const updates: string[] = [];
      const values: any[] = [];
      let idx = 1;
      if (name !== undefined) { updates.push(`name = $${idx++}`); values.push(name); }
      if (age !== undefined) { updates.push(`age = $${idx++}`); values.push(age); }
      if (gender !== undefined) { updates.push(`gender = $${idx++}`); values.push(gender); }
      if (situation_tags !== undefined) { updates.push(`situation_tags = $${idx++}`); values.push(situation_tags); }
      if (bio !== undefined) { updates.push(`bio = $${idx++}`); values.push(bio); }
      if (photo_url !== undefined) { updates.push(`photo_url = $${idx++}`); values.push(photo_url); }
      if (cross_path_alert !== undefined) { updates.push(`cross_path_alert = $${idx++}`); values.push(cross_path_alert); }
      if (theme !== undefined) { updates.push(`theme = $${idx++}`); values.push(theme); }
      if (onboarding_complete !== undefined) { updates.push(`onboarding_complete = $${idx++}`); values.push(onboarding_complete); }
      updates.push(`updated_at = NOW()`);
      values.push(req.userId);
      await pool.query(
        `UPDATE users SET ${updates.join(", ")} WHERE id = $${idx}`,
        values
      );
      const result = await pool.query(
        "SELECT id, email, name, age, gender, situation_tags, photo_url, bio, onboarding_complete, cross_path_alert, theme FROM users WHERE id = $1",
        [req.userId]
      );
      return res.json(result.rows[0]);
    } catch (err) {
      console.error("Profile update error:", err);
      return res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // ---------- PRESENCE ----------

  app.post("/api/presence", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const { lat, lng } = req.body;
    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ error: "Location required" });
    }
    const roundedLat = Math.round(lat * 1000) / 1000;
    const roundedLng = Math.round(lng * 1000) / 1000;
    const geohash = encodeGeohash(roundedLat, roundedLng, 6);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    try {
      await pool.query(
        `INSERT INTO presence (user_id, geohash, lat, lng, expires_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id) DO UPDATE SET geohash = $2, lat = $3, lng = $4, expires_at = $5, created_at = NOW()`,
        [req.userId, geohash, roundedLat, roundedLng, expiresAt]
      );

      const nearbyUsers = await pool.query(
        `SELECT p.user_id, p.lat, p.lng
         FROM presence p
         WHERE p.user_id != $1
           AND p.geohash LIKE $2
           AND p.expires_at > NOW()
           AND p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = $1)
           AND p.user_id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = $1)`,
        [req.userId, geohash.slice(0, 5) + "%"]
      );

      for (const nearby of nearbyUsers.rows) {
        const distance = haversineDistance(roundedLat, roundedLng, nearby.lat, nearby.lng);
        if (distance <= 500) {
          await pool.query(
            `INSERT INTO past_nearby (user1_id, user2_id, last_seen_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (user1_id, user2_id) DO UPDATE SET last_seen_at = NOW(), duration_minutes = past_nearby.duration_minutes + 1`,
            [req.userId, nearby.user_id]
          );
          await pool.query(
            `INSERT INTO past_nearby (user1_id, user2_id, last_seen_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (user1_id, user2_id) DO UPDATE SET last_seen_at = NOW(), duration_minutes = past_nearby.duration_minutes + 1`,
            [nearby.user_id, req.userId]
          );
        }
      }

      return res.json({ geohash, expiresAt });
    } catch (err) {
      console.error("Presence error:", err);
      return res.status(500).json({ error: "Failed to update presence" });
    }
  });

  app.delete("/api/presence", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    await pool.query("DELETE FROM presence WHERE user_id = $1", [req.userId]);
    return res.json({ success: true });
  });

  // ---------- NEARBY ----------

  app.get("/api/nearby", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    try {
      const myPresence = await pool.query(
        "SELECT geohash, lat, lng FROM presence WHERE user_id = $1 AND expires_at > NOW()",
        [req.userId]
      );
      if (myPresence.rows.length === 0) {
        return res.json({ count: 0, users: [] });
      }
      const { geohash, lat, lng } = myPresence.rows[0];
      const prefix = geohash.slice(0, 5);

      const result = await pool.query(
        `SELECT p.user_id, p.lat, p.lng
         FROM presence p
         WHERE p.user_id != $1
           AND p.geohash LIKE $2
           AND p.expires_at > NOW()
           AND p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = $1)
           AND p.user_id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = $1)`,
        [req.userId, prefix + "%"]
      );

      const nearby = result.rows.filter((u: any) => {
        const dist = haversineDistance(lat, lng, u.lat, u.lng);
        return dist <= 500;
      });

      const alreadyLiked = await pool.query(
        "SELECT to_user_id FROM likes WHERE from_user_id = $1",
        [req.userId]
      );
      const likedIds = new Set(alreadyLiked.rows.map((r: any) => r.to_user_id));

      return res.json({
        count: nearby.length,
        users: nearby.map((u: any) => ({
          anonymousId: u.user_id,
          alreadyLiked: likedIds.has(u.user_id),
        })),
      });
    } catch (err) {
      console.error("Nearby error:", err);
      return res.status(500).json({ error: "Failed to get nearby users" });
    }
  });

  // ---------- LIKES ----------

  app.post("/api/likes", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const { toUserId } = req.body;
    if (!toUserId) return res.status(400).json({ error: "toUserId required" });
    if (toUserId === req.userId) return res.status(400).json({ error: "Cannot like yourself" });

    if (!checkLikeRateLimit(req.userId!)) {
      return res.status(429).json({ error: "Rate limit: 3 likes per hour" });
    }

    try {
      const existing = await pool.query(
        "SELECT id FROM likes WHERE from_user_id = $1 AND to_user_id = $2",
        [req.userId, toUserId]
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: "Already liked" });
      }

      await pool.query(
        "INSERT INTO likes (from_user_id, to_user_id) VALUES ($1, $2)",
        [req.userId, toUserId]
      );

      const mutual = await pool.query(
        "SELECT id FROM likes WHERE from_user_id = $1 AND to_user_id = $2",
        [toUserId, req.userId]
      );

      if (mutual.rows.length > 0) {
        const existingMatch = await pool.query(
          `SELECT id FROM matches WHERE (user1_id = $1 AND user2_id = $2) OR (user1_id = $2 AND user2_id = $1)`,
          [req.userId, toUserId]
        );
        if (existingMatch.rows.length === 0) {
          await pool.query(
            "INSERT INTO matches (user1_id, user2_id, chat_unlocked_at) VALUES ($1, $2, NOW())",
            [req.userId, toUserId]
          );
          return res.json({ liked: true, matched: true });
        }
      }

      return res.json({ liked: true, matched: false });
    } catch (err) {
      console.error("Like error:", err);
      return res.status(500).json({ error: "Failed to send like" });
    }
  });

  // ---------- MATCHES ----------

  app.get("/api/matches", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT m.id, m.created_at, m.chat_unlocked_at,
                CASE WHEN m.user1_id = $1 THEN m.user2_id ELSE m.user1_id END as other_user_id,
                u.name, u.photo_url, u.age, u.gender, u.situation_tags,
                (SELECT content FROM messages WHERE match_id = m.id ORDER BY created_at DESC LIMIT 1) as last_message,
                (SELECT created_at FROM messages WHERE match_id = m.id ORDER BY created_at DESC LIMIT 1) as last_message_at
         FROM matches m
         JOIN users u ON u.id = CASE WHEN m.user1_id = $1 THEN m.user2_id ELSE m.user1_id END
         WHERE m.user1_id = $1 OR m.user2_id = $1
         ORDER BY COALESCE(last_message_at, m.created_at) DESC`,
        [req.userId]
      );
      return res.json(result.rows);
    } catch (err) {
      console.error("Matches error:", err);
      return res.status(500).json({ error: "Failed to get matches" });
    }
  });

  // ---------- MESSAGES ----------

  app.get("/api/messages/:matchId", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const { matchId } = req.params;
    try {
      const matchCheck = await pool.query(
        "SELECT id FROM matches WHERE id = $1 AND (user1_id = $2 OR user2_id = $2)",
        [matchId, req.userId]
      );
      if (matchCheck.rows.length === 0) {
        return res.status(403).json({ error: "Not authorized" });
      }
      const result = await pool.query(
        `SELECT id, match_id, sender_id, content, message_type, created_at
         FROM messages WHERE match_id = $1 ORDER BY created_at ASC`,
        [matchId]
      );
      return res.json(result.rows);
    } catch (err) {
      return res.status(500).json({ error: "Failed to get messages" });
    }
  });

  app.post("/api/messages/:matchId", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const { matchId } = req.params;
    const { content, message_type = "text" } = req.body;
    if (!content) return res.status(400).json({ error: "Content required" });

    try {
      const matchCheck = await pool.query(
        "SELECT id, chat_unlocked_at FROM matches WHERE id = $1 AND (user1_id = $2 OR user2_id = $2)",
        [matchId, req.userId]
      );
      if (matchCheck.rows.length === 0) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const match = matchCheck.rows[0];
      const unlockTime = new Date(match.chat_unlocked_at);
      const fiveMinutesAfterUnlock = new Date(unlockTime.getTime() + 5 * 60 * 1000);
      const isIntrovertMode = new Date() < fiveMinutesAfterUnlock;

      if (isIntrovertMode && message_type === "text") {
        if (content.length > 50 || !/^[\p{Emoji}\s]+$/u.test(content)) {
          return res.status(403).json({
            error: "Introvert Mode: Only emojis and preset messages for the first 5 minutes",
            introvert_mode: true
          });
        }
      }

      const result = await pool.query(
        "INSERT INTO messages (match_id, sender_id, content, message_type) VALUES ($1, $2, $3, $4) RETURNING *",
        [matchId, req.userId, content, message_type]
      );
      return res.json(result.rows[0]);
    } catch (err) {
      console.error("Message error:", err);
      return res.status(500).json({ error: "Failed to send message" });
    }
  });

  // ---------- PAST NEARBY ----------

  app.get("/api/past-nearby", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT pn.id, pn.user2_id as other_user_id, pn.last_seen_at, pn.duration_minutes,
                u.name, u.age, u.gender, u.situation_tags,
                EXISTS(SELECT 1 FROM likes WHERE from_user_id = $1 AND to_user_id = pn.user2_id) as i_liked,
                EXISTS(SELECT 1 FROM matches m WHERE (m.user1_id = $1 AND m.user2_id = pn.user2_id) OR (m.user1_id = pn.user2_id AND m.user2_id = $1)) as matched
         FROM past_nearby pn
         JOIN users u ON u.id = pn.user2_id
         WHERE pn.user1_id = $1
           AND pn.last_seen_at > NOW() - INTERVAL '48 hours'
           AND pn.user2_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = $1)
         ORDER BY pn.last_seen_at DESC`,
        [req.userId]
      );
      return res.json(result.rows);
    } catch (err) {
      console.error("Past nearby error:", err);
      return res.status(500).json({ error: "Failed to get past nearby" });
    }
  });

  // ---------- SAFETY ----------

  app.post("/api/block", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "userId required" });
    try {
      await pool.query(
        "INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [req.userId, userId]
      );
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ error: "Failed to block user" });
    }
  });

  app.post("/api/report", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    const { userId, reason } = req.body;
    if (!userId || !reason) return res.status(400).json({ error: "userId and reason required" });
    try {
      await pool.query(
        "INSERT INTO reports (reporter_id, reported_id, reason) VALUES ($1, $2, $3)",
        [req.userId, userId, reason]
      );
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ error: "Failed to report user" });
    }
  });

  app.delete("/api/account", authMiddleware as any, async (req: AuthenticatedRequest, res) => {
    try {
      await pool.query("DELETE FROM users WHERE id = $1", [req.userId]);
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ error: "Failed to delete account" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
