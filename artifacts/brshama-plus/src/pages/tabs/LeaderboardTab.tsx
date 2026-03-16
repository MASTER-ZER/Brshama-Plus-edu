import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Trophy, Star, Zap, Medal, Crown } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function authFetch(url: string) {
  const token = localStorage.getItem("auth_token");
  return fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
}

function getRankStyle(rank: number) {
  if (rank === 1) return { bg: "from-yellow-400 to-amber-500", glow: "rgba(245,158,11,0.7)", icon: "👑", color: "#ffd700" };
  if (rank === 2) return { bg: "from-slate-300 to-slate-400", glow: "rgba(148,163,184,0.6)", icon: "🥈", color: "#c0c0c0" };
  if (rank === 3) return { bg: "from-orange-400 to-red-500", glow: "rgba(251,146,60,0.6)", icon: "🥉", color: "#cd7f32" };
  return { bg: "from-blue-500/20 to-violet-500/20", glow: "rgba(139,92,246,0.2)", icon: null, color: "rgba(255,255,255,0.5)" };
}

function xpToLevel(xp: number) {
  if (xp >= 5000) return { label: "💎 داياموند", color: "#00d4ff" };
  if (xp >= 2000) return { label: "🥇 ذهبي", color: "#ffd700" };
  if (xp >= 500)  return { label: "🥈 فضي", color: "#c0c0c0" };
  return { label: "🥉 برونز", color: "#cd7f32" };
}

export function LeaderboardTab() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch(`${BASE}/api/leaderboard`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
          <Trophy className="w-8 h-8 text-yellow-400" />
        </motion.div>
      </div>
    );
  }

  const list: any[] = data?.leaderboard || [];
  const myRank = data?.myRank;
  const top3 = list.slice(0, 3);
  const rest = list.slice(3);

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-black text-white">قائمة المتصدرين</h2>
        <p className="text-white/40 text-sm mt-1">أفضل الطلاب في المنصة</p>
      </div>

      {/* My rank badge */}
      {myRank && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-3 flex items-center gap-3"
          style={{
            background: "linear-gradient(135deg, rgba(59,11,245,0.15), rgba(0,180,245,0.1))",
            border: "1px solid rgba(59,11,245,0.3)",
            boxShadow: "0 0 20px rgba(59,11,245,0.1)",
          }}
        >
          <div className="w-10 h-10 rounded-full flex items-center justify-center font-black text-white text-sm"
            style={{ background: "linear-gradient(135deg, #3b0ff5, #00b4f5)" }}>
            #{myRank.rank}
          </div>
          <div className="flex-1">
            <p className="text-white font-black text-sm">ترتيبك الحالي</p>
            <p className="text-white/50 text-xs">{myRank.totalXP.toLocaleString()} نقطة XP</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-black" style={{ color: xpToLevel(myRank.totalXP).color }}>
              {xpToLevel(myRank.totalXP).label}
            </p>
          </div>
        </motion.div>
      )}

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <div className="flex items-end justify-center gap-3 pt-4 pb-2">
          {/* 2nd place */}
          {top3[1] && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="flex flex-col items-center gap-2 w-24">
              <div className="text-2xl">🥈</div>
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-400"
                style={{ boxShadow: "0 0 16px rgba(148,163,184,0.5)" }}>
                {top3[1].profilePhoto
                  ? <img src={top3[1].profilePhoto} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-slate-600 flex items-center justify-center text-white font-black text-lg">{top3[1].fullName?.[0] || "؟"}</div>}
              </div>
              <p className="text-white/80 text-xs font-bold text-center truncate w-full">{top3[1].fullName || "طالب"}</p>
              <div className="rounded-xl py-2 px-3 text-center font-black text-white text-xs"
                style={{ background: "linear-gradient(135deg, #64748b, #94a3b8)", boxShadow: "0 4px 16px rgba(148,163,184,0.3)" }}>
                {top3[1].totalXP.toLocaleString()} XP
              </div>
            </motion.div>
          )}

          {/* 1st place */}
          {top3[0] && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-2 w-28 -mb-2">
              <Crown className="w-7 h-7 text-yellow-400" style={{ filter: "drop-shadow(0 0 8px rgba(245,158,11,0.8))" }} />
              <div className="w-20 h-20 rounded-full overflow-hidden border-3 border-yellow-400"
                style={{ boxShadow: "0 0 24px rgba(245,158,11,0.7), 0 0 48px rgba(245,158,11,0.3)", border: "3px solid #ffd700" }}>
                {top3[0].profilePhoto
                  ? <img src={top3[0].profilePhoto} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-yellow-900/50 flex items-center justify-center text-white font-black text-xl">{top3[0].fullName?.[0] || "؟"}</div>}
              </div>
              <p className="text-white font-black text-sm text-center truncate w-full">{top3[0].fullName || "طالب"}</p>
              <div className="rounded-xl py-2 px-3 text-center font-black text-white text-sm"
                style={{ background: "linear-gradient(135deg, #f59e0b, #fbbf24)", boxShadow: "0 4px 20px rgba(245,158,11,0.5)" }}>
                {top3[0].totalXP.toLocaleString()} XP
              </div>
            </motion.div>
          )}

          {/* 3rd place */}
          {top3[2] && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="flex flex-col items-center gap-2 w-24">
              <div className="text-2xl">🥉</div>
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-orange-400"
                style={{ boxShadow: "0 0 16px rgba(251,146,60,0.5)" }}>
                {top3[2].profilePhoto
                  ? <img src={top3[2].profilePhoto} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-orange-900/50 flex items-center justify-center text-white font-black text-lg">{top3[2].fullName?.[0] || "؟"}</div>}
              </div>
              <p className="text-white/80 text-xs font-bold text-center truncate w-full">{top3[2].fullName || "طالب"}</p>
              <div className="rounded-xl py-2 px-3 text-center font-black text-white text-xs"
                style={{ background: "linear-gradient(135deg, #f97316, #fb923c)", boxShadow: "0 4px 16px rgba(249,115,22,0.3)" }}>
                {top3[2].totalXP.toLocaleString()} XP
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Rest of leaderboard */}
      {rest.length > 0 && (
        <div className="space-y-2">
          {rest.map((entry: any, i: number) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="rounded-2xl p-3 flex items-center gap-3"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div className="w-8 text-center font-black text-white/40 text-sm">#{entry.rank}</div>
              <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border border-white/10">
                {entry.profilePhoto
                  ? <img src={entry.profilePhoto} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-white/10 flex items-center justify-center text-white font-black text-sm">{entry.fullName?.[0] || "؟"}</div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-sm truncate">{entry.fullName || "طالب"}</p>
                <p className="text-white/30 text-xs">{entry.grade || ""} · {entry.governorate || ""}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-black text-sm" style={{ color: xpToLevel(entry.totalXP).color }}>
                  {entry.totalXP.toLocaleString()} XP
                </p>
                <p className="text-white/30 text-xs">{entry.quizzesTaken} كويز</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {list.length === 0 && (
        <div className="text-center py-16">
          <Trophy className="w-16 h-16 text-white/10 mx-auto mb-4" />
          <p className="text-white/30 font-bold">لا يوجد بيانات بعد</p>
          <p className="text-white/20 text-sm">اعمل كويزات وهتظهر هنا!</p>
        </div>
      )}
    </div>
  );
}
