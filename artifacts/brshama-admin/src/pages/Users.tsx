import { AdminLayout } from "@/components/AdminLayout";
import { useAdminHeaders } from "@/hooks/use-admin-auth";
import { useGetAdminUsers, useBanUser, useUnbanUser, getGetAdminUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldBan, ShieldCheck, Search, Eye, X, BookOpen, CreditCard, Phone, MapPin, Calendar, GraduationCap, User, TrendingUp, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

function adminFetch(path: string) {
  const token = localStorage.getItem("admin_token");
  return fetch(`/api${path}`, {
    headers: { Authorization: token ? `Bearer ${token}` : "" },
  }).then(r => r.json());
}

const GRADE_NAMES: Record<string, string> = {
  grade4_primary: "الصف الرابع الابتدائي",
  grade5_primary: "الصف الخامس الابتدائي",
  grade6_primary: "الصف السادس الابتدائي",
  grade1_middle: "الصف الأول الإعدادي",
  grade2_middle: "الصف الثاني الإعدادي",
  grade3_middle: "الصف الثالث الإعدادي",
  grade1_high: "الصف الأول الثانوي",
  grade2_high: "الصف الثاني الثانوي",
  grade3_high: "الصف الثالث الثانوي",
};

const STATUS_LABELS: Record<string, string> = {
  awaiting_review: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};
const STATUS_COLORS: Record<string, string> = {
  awaiting_review: "text-yellow-400 bg-yellow-500/10",
  approved: "text-green-400 bg-green-500/10",
  rejected: "text-red-400 bg-red-500/10",
};

type StudentFull = {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  grade: string;
  semester: string;
  gender: string;
  birthDate: string;
  governorate: string;
  profilePhoto: string;
  isBanned: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  subscriptions: { courseId: number; courseName: string; courseGrade: string; isActive: boolean; subscribedAt: string }[];
  payments: { id: number; amount: string; status: string; createdAt: string; courseName: string }[];
};

function StudentModal({ userId, onClose }: { userId: number; onClose: () => void }) {
  const [data, setData] = useState<StudentFull | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch(`/admin/users/${userId}/full`)
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [userId]);

  const genderLabel = data?.gender === "male" ? "ذكر" : data?.gender === "female" ? "أنثى" : "—";
  const semesterLabel = data?.semester === "first" ? "الترم الأول" : data?.semester === "second" ? "الترم الثاني" : "—";
  const gradeLabel = GRADE_NAMES[data?.grade || ""] || data?.grade || "—";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[#0f0f1a] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b border-white/10 sticky top-0 bg-[#0f0f1a] z-10">
          <div className="flex items-center gap-3">
            {data?.profilePhoto ? (
              <img src={data.profilePhoto} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-primary/40" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="w-6 h-6 text-primary" />
              </div>
            )}
            <div>
              <h2 className="text-white font-bold text-lg">{loading ? "جاري التحميل..." : data?.fullName || "بدون اسم"}</h2>
              <p className="text-slate-400 text-sm">{data?.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400">جاري التحميل...</div>
        ) : data ? (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Phone, label: "رقم الهاتف", value: data.phone || "—" },
                { icon: MapPin, label: "المحافظة", value: data.governorate || "—" },
                { icon: GraduationCap, label: "الصف الدراسي", value: gradeLabel },
                { icon: GraduationCap, label: "الترم", value: semesterLabel },
                { icon: User, label: "النوع", value: genderLabel },
                { icon: Calendar, label: "تاريخ الميلاد", value: data.birthDate || "—" },
                { icon: Calendar, label: "تاريخ التسجيل", value: new Date(data.createdAt).toLocaleDateString("ar-EG") },
                { icon: User, label: "أكمل البيانات", value: data.onboardingCompleted ? "✅ نعم" : "❌ لا" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-white/5 rounded-xl p-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">{label}</p>
                    <p className="text-white text-sm font-semibold mt-0.5">{value}</p>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                الاشتراكات ({data.subscriptions.length})
              </h3>
              {data.subscriptions.length === 0 ? (
                <p className="text-slate-500 text-sm bg-white/5 rounded-xl p-4 text-center">لا توجد اشتراكات</p>
              ) : (
                <div className="space-y-2">
                  {data.subscriptions.map(s => (
                    <div key={s.courseId} className="bg-white/5 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <p className="text-white text-sm font-semibold">{s.courseName}</p>
                        <p className="text-slate-500 text-xs">{GRADE_NAMES[s.courseGrade] || s.courseGrade} • {new Date(s.subscribedAt).toLocaleDateString("ar-EG")}</p>
                      </div>
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${s.isActive ? "text-green-400 bg-green-500/10" : "text-red-400 bg-red-500/10"}`}>
                        {s.isActive ? "نشط" : "منتهي"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary" />
                طلبات الدفع ({data.payments.length})
              </h3>
              {data.payments.length === 0 ? (
                <p className="text-slate-500 text-sm bg-white/5 rounded-xl p-4 text-center">لا توجد طلبات دفع</p>
              ) : (
                <div className="space-y-2">
                  {data.payments.map(p => (
                    <div key={p.id} className="bg-white/5 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <p className="text-white text-sm font-semibold">{p.courseName || "—"}</p>
                        <p className="text-slate-500 text-xs">{new Date(p.createdAt).toLocaleDateString("ar-EG")}</p>
                      </div>
                      <div className="text-left">
                        <p className="text-white text-sm font-bold">{p.amount} ج.م</p>
                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${STATUS_COLORS[p.status] || "text-slate-400 bg-white/5"}`}>
                          {STATUS_LABELS[p.status] || p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-red-400">حدث خطأ في تحميل البيانات</div>
        )}
      </div>
    </div>
  );
}

export default function Users() {
  const headers = useAdminHeaders();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useGetAdminUsers({}, { ...headers });
  const banMutation = useBanUser({ ...headers });
  const unbanMutation = useUnbanUser({ ...headers });
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  const toggleBan = async (id: number, banned: boolean) => {
    try {
      if (banned) await unbanMutation.mutateAsync({ userId: id });
      else await banMutation.mutateAsync({ userId: id });
      queryClient.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
    } catch { alert("حدث خطأ"); }
  };

  const filtered = users?.filter((u) =>
    !search || u.fullName?.includes(search) || u.email?.includes(search) || u.phone?.includes(search)
  );

  return (
    <AdminLayout>
      {selectedUserId !== null && (
        <StudentModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">إدارة الطلاب</h1>
          <p className="text-slate-400 text-sm mt-1">{users?.length || 0} طالب مسجل</p>
        </div>
        <div className="flex items-center gap-3">
          <PromoteGradesButton />
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="بحث باسم أو إيميل أو موبايل..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl py-2 pr-10 pl-4 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-primary/50 w-72"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : (
        <div className="bg-black/40 border border-white/5 rounded-2xl overflow-hidden">
          <table className="w-full text-right">
            <thead className="bg-white/5 text-slate-400 text-xs uppercase tracking-wider">
              <tr>
                <th className="p-4 font-medium">الطالب</th>
                <th className="p-4 font-medium hidden md:table-cell">الصف</th>
                <th className="p-4 font-medium hidden lg:table-cell">الاشتراكات</th>
                <th className="p-4 font-medium hidden lg:table-cell">تاريخ التسجيل</th>
                <th className="p-4 font-medium">الحالة</th>
                <th className="p-4 font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered?.map((u) => (
                <tr key={u.id} className={`hover:bg-white/[0.03] transition-colors ${u.isBanned ? "opacity-50" : ""}`}>
                  <td className="p-4">
                    <div className="font-bold text-white text-sm">{u.fullName || "بدون اسم"}</div>
                    <div className="text-xs text-slate-500">{u.email} • {u.phone}</div>
                  </td>
                  <td className="p-4 text-slate-300 text-sm hidden md:table-cell">{GRADE_NAMES[u.grade || ""] || u.grade || "—"}</td>
                  <td className="p-4 hidden lg:table-cell">
                    <span className="bg-primary/20 text-primary px-2 py-1 rounded-full text-xs font-bold border border-primary/30">
                      {u.subscriptionsCount} مواد
                    </span>
                  </td>
                  <td className="p-4 text-slate-500 text-xs hidden lg:table-cell">
                    {new Date(u.createdAt).toLocaleDateString("ar-EG")}
                  </td>
                  <td className="p-4">
                    {u.isBanned ? (
                      <span className="text-red-400 text-xs font-bold bg-red-500/10 px-2 py-1 rounded-full">محظور</span>
                    ) : (
                      <span className="text-green-400 text-xs font-bold bg-green-500/10 px-2 py-1 rounded-full">نشط</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedUserId(u.id)}
                        className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-white transition-all flex items-center gap-1.5 text-xs font-bold"
                        title="عرض البيانات الكاملة"
                      >
                        <Eye className="w-4 h-4" />
                        <span className="hidden sm:inline">تفاصيل</span>
                      </button>
                      <button
                        onClick={() => toggleBan(u.id, u.isBanned)}
                        className={`p-2 rounded-lg transition-all flex items-center gap-1.5 text-xs font-bold ${
                          u.isBanned
                            ? "bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white"
                            : "bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white"
                        }`}
                      >
                        {u.isBanned ? <><ShieldCheck className="w-4 h-4" /><span className="hidden sm:inline">فك الحظر</span></> : <><ShieldBan className="w-4 h-4" /><span className="hidden sm:inline">حظر</span></>}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered?.length === 0 && (
            <div className="text-center py-12 text-slate-500">لا توجد نتائج</div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}

function PromoteGradesButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ promoted: number; total: number } | null>(null);

  async function handlePromote() {
    if (!confirm("هل أنت متأكد من ترقية جميع الطلاب للصف التالي؟ هذا الإجراء لا يمكن التراجع عنه.")) return;
    setLoading(true);
    setResult(null);
    try {
      const token = localStorage.getItem("admin_token") || "";
      const res = await fetch("/api/admin/promote-grades", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setResult(data);
      setTimeout(() => setResult(null), 5000);
    } catch {
      alert("حدث خطأ في الترقية");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative">
      <button
        onClick={handlePromote}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 transition-colors disabled:opacity-50"
        title="ترقية جميع الطلاب للصف التالي"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
        ترقية الصفوف
      </button>
      {result && (
        <div className="absolute top-full right-0 mt-2 bg-green-900/90 border border-green-500/30 rounded-xl px-4 py-2 text-sm text-green-300 font-bold whitespace-nowrap z-50">
          ✓ تمت ترقية {result.promoted} طالب من {result.total}
        </div>
      )}
    </div>
  );
}
