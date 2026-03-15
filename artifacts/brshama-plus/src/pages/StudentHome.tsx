import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlayCircle, CheckCircle, BookOpen, Star, User,
  Phone, MapPin, Camera, Loader2, Save, TrendingUp,
  Clock, Award, Target,
} from "lucide-react";
import { useGetCourses } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP, cn } from "@/lib/utils";

const EGYPTIAN_GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحيرة", "الفيوم",
  "الغربية", "الإسماعيلية", "المنوفية", "المنيا", "القليوبية", "الوادي الجديد",
  "السويس", "أسوان", "أسيوط", "بني سويف", "بورسعيد", "دمياط",
  "الشرقية", "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر",
  "قنا", "شمال سيناء", "سوهاج", "البحر الأحمر"
];

type Tab = "courses" | "subscriptions" | "profile";

export default function StudentHome() {
  const { user, setUser } = useAuth();
  const headers = useAuthHeaders();
  const [activeTab, setActiveTab] = useState<Tab>("courses");

  const { data: courses, isLoading: coursesLoading } = useGetCourses(
    { grade: user?.grade || undefined },
    { ...headers, query: { enabled: !!user } }
  );

  return (
    <StudentLayout>
      {/* Tab Bar */}
      <div className="flex bg-black/20 rounded-2xl p-1 mb-8 gap-1 border border-white/5">
        {([
          { key: "courses", label: "المواد", icon: BookOpen },
          { key: "subscriptions", label: "اشتراكاتي", icon: Star },
          { key: "profile", label: "بروفايل", icon: User },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm transition-all duration-200",
              activeTab === key
                ? "bg-primary/30 text-white border border-primary/40 shadow-md"
                : "text-white/50 hover:text-white hover:bg-white/5"
            )}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "courses" && (
          <motion.div
            key="courses"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <CoursesTab courses={courses} isLoading={coursesLoading} user={user} />
          </motion.div>
        )}
        {activeTab === "subscriptions" && (
          <motion.div
            key="subscriptions"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <SubscriptionsTab headers={headers} />
          </motion.div>
        )}
        {activeTab === "profile" && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <ProfileTab user={user} headers={headers} setUser={setUser} />
          </motion.div>
        )}
      </AnimatePresence>
    </StudentLayout>
  );
}

function CoursesTab({ courses, isLoading, user }: { courses: any[] | undefined, isLoading: boolean, user: any }) {
  return (
    <>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">مواد {user?.grade || "صفك"}</h2>
        <p className="text-white/60">اختر المادة وابدأ رحلة التفوق</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64 text-white">
          <Loader2 className="w-8 h-8 animate-spin mr-3" />
          جاري تحميل المواد...
        </div>
      ) : !courses?.length ? (
        <div className="glass-panel p-12 text-center rounded-3xl">
          <BookOpen className="w-16 h-16 text-white/20 mx-auto mb-4" />
          <p className="text-xl text-white/60">لا توجد مواد متاحة حالياً لصفك الدراسي.</p>
        </div>
      ) : (
        <div className="relative w-full overflow-hidden pb-12 pt-4">
          <div className="flex gap-6 lg:gap-10 overflow-x-auto snap-x snap-mandatory px-4 pb-16 pt-8 scrollbar-hide perspective-1000">
            {courses.map((course: any, idx: number) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 50, rotateY: 20 }}
                animate={{ opacity: 1, y: 0, rotateY: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="snap-center shrink-0 w-72 lg:w-80 relative group cursor-pointer preserve-3d"
              >
                <Link href={`/courses/${course.id}`}>
                  <div className="glass-card rounded-2xl overflow-hidden aspect-[3/4] relative transform transition-all duration-500 group-hover:scale-110 group-hover:-translate-y-4 group-hover:z-50 shadow-black/50 shadow-2xl">
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.name} className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-80 group-hover:opacity-100 transition-opacity" />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-tr from-primary to-blue-600 mix-blend-overlay opacity-50" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      {course.isSubscribed && (
                        <div className="inline-flex items-center gap-1.5 bg-green-500/20 text-green-300 border border-green-500/30 px-3 py-1 rounded-full text-xs font-bold mb-3 backdrop-blur-md">
                          <CheckCircle className="w-3.5 h-3.5" />
                          مشترك
                        </div>
                      )}
                      <h3 className="text-2xl font-bold text-white mb-1 shadow-black drop-shadow-md">{course.name}</h3>
                      <p className="text-white/70 text-sm mb-4 line-clamp-2">{course.teacherName}</p>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-accent text-lg drop-shadow-md">{formatEGP(course.price)}</span>
                        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md group-hover:bg-primary group-hover:text-white transition-colors text-white">
                          <PlayCircle className="w-5 h-5" />
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function SubscriptionsTab({ headers }: { headers: any }) {
  const [subs, setSubs] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/subscriptions", {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(r => r.json())
      .then(data => { setSubs(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 text-white">
        <Loader2 className="w-8 h-8 animate-spin mr-3" />
        جاري التحميل...
      </div>
    );
  }

  if (!subs?.length) {
    return (
      <div className="glass-panel p-12 text-center rounded-3xl">
        <Star className="w-16 h-16 text-white/20 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-white mb-2">لا توجد اشتراكات حالياً</h3>
        <p className="text-white/60 mb-6">اشترك في مادة للبدء في رحلة التعلم</p>
        <Link href="/home" className="btn-primary px-6 py-3 rounded-xl font-bold inline-block">
          تصفح المواد
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">اشتراكاتي</h2>
        <p className="text-white/60">المواد التي اشتركت فيها</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subs.map((sub: any) => (
          <motion.div
            key={sub.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-2xl p-6 border border-green-500/20"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-400" />
              </div>
              <span className="text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded-full font-bold">نشط</span>
            </div>
            <h3 className="text-lg font-bold text-white mb-1">{sub.courseName}</h3>
            {sub.expiresAt && (
              <div className="flex items-center gap-2 text-white/50 text-sm mt-3">
                <Clock className="w-4 h-4" />
                <span>ينتهي: {new Date(sub.expiresAt).toLocaleDateString("ar-EG")}</span>
              </div>
            )}
            <Link
              href={`/courses/${sub.courseId}`}
              className="mt-4 w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white py-2 px-4 rounded-xl transition-colors font-bold text-sm"
            >
              <PlayCircle className="w-4 h-4" />
              استمر في التعلم
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function ProfileTab({ user, headers, setUser }: { user: any, headers: any, setUser: any }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(user?.profilePhoto || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    gender: user?.gender || "male",
    governorate: user?.governorate || "",
  });

  const handlePhotoUpload = async (file: File) => {
    setPhotoUploading(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const token = localStorage.getItem("auth_token");
      const res = await fetch("/api/student/profile/photo", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.profilePhoto) {
        setProfilePhoto(data.profilePhoto);
        setUser({ ...user, profilePhoto: data.profilePhoto });
      }
    } catch {
      alert("فشل رفع الصورة");
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch("/api/student/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setUser({ ...user, ...data });
        setEditing(false);
      } else {
        alert(data.message || "فشل حفظ البيانات");
      }
    } catch {
      alert("حدث خطأ في الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">بروفايل</h2>
        <p className="text-white/60">تابع مسيرتك الدراسية وحدّث بياناتك</p>
      </div>

      {/* Profile Card */}
      <div className="glass-panel rounded-3xl p-8 mb-6">
        <div className="flex flex-col sm:flex-row items-center gap-6 mb-8">
          {/* Profile Photo */}
          <div className="relative">
            <div
              className="w-24 h-24 rounded-full bg-primary/20 border-2 border-primary/50 overflow-hidden cursor-pointer relative group"
              onClick={() => fileInputRef.current?.click()}
            >
              {profilePhoto ? (
                <img src={profilePhoto} alt="صورة الملف الشخصي" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-10 h-10 text-primary/60" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {photoUploading ? (
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                ) : (
                  <Camera className="w-6 h-6 text-white" />
                )}
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
            />
            <p className="text-white/40 text-xs text-center mt-2">اضغط لتغيير الصورة</p>
          </div>

          <div className="text-center sm:text-right">
            <h3 className="text-2xl font-bold text-white">{user?.fullName || "الطالب"}</h3>
            <p className="text-white/60 text-sm mt-1">{user?.email}</p>
            <div className="flex items-center gap-2 justify-center sm:justify-start mt-2">
              <span className="bg-primary/20 text-primary text-xs px-3 py-1 rounded-full font-bold border border-primary/30">
                {user?.grade || "غير محدد"}
              </span>
              {user?.governorate && (
                <span className="bg-white/10 text-white/60 text-xs px-3 py-1 rounded-full">
                  {user.governorate}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Study Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8 p-4 bg-white/5 rounded-2xl">
          <div className="text-center">
            <div className="text-2xl font-bold text-accent">0</div>
            <div className="text-xs text-white/50 mt-1">درس مكتمل</div>
          </div>
          <div className="text-center border-x border-white/10">
            <div className="text-2xl font-bold text-green-400">0</div>
            <div className="text-xs text-white/50 mt-1">اختبار ناجح</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">0</div>
            <div className="text-xs text-white/50 mt-1">ساعة دراسة</div>
          </div>
        </div>

        {/* Editable Fields */}
        {editing ? (
          <div className="space-y-4">
            <div>
              <label className="block text-white/70 text-sm font-bold mb-2">الاسم الرباعي</label>
              <input
                type="text"
                className="glass-input w-full"
                value={form.fullName}
                onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-white/70 text-sm font-bold mb-2">رقم الهاتف</label>
              <input
                type="tel"
                className="glass-input w-full"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-white/70 text-sm font-bold mb-2">النوع</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, gender: "male" }))}
                  className={cn(
                    "flex-1 py-3 rounded-xl border-2 font-bold transition-all flex items-center justify-center gap-2",
                    form.gender === "male"
                      ? "bg-blue-500/20 border-blue-400 text-blue-300"
                      : "border-white/10 text-white/50 hover:border-white/30"
                  )}
                >
                  <span>👦</span> ذكر
                </button>
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, gender: "female" }))}
                  className={cn(
                    "flex-1 py-3 rounded-xl border-2 font-bold transition-all flex items-center justify-center gap-2",
                    form.gender === "female"
                      ? "bg-pink-500/20 border-pink-400 text-pink-300"
                      : "border-white/10 text-white/50 hover:border-white/30"
                  )}
                >
                  <span>👧</span> أنثى
                </button>
              </div>
            </div>
            <div>
              <label className="block text-white/70 text-sm font-bold mb-2">المحافظة</label>
              <select
                className="glass-input w-full appearance-none"
                value={form.governorate}
                onChange={e => setForm(f => ({ ...f, governorate: e.target.value }))}
              >
                <option value="">اختر المحافظة</option>
                {EGYPTIAN_GOVERNORATES.map(g => (
                  <option key={g} value={g} className="bg-gray-900">{g}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 btn-primary flex items-center justify-center gap-2 py-3"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                حفظ التغييرات
              </button>
              <button
                onClick={() => setEditing(false)}
                className="flex-1 bg-white/10 text-white py-3 rounded-xl font-bold hover:bg-white/20 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {[
              { icon: User, label: "الاسم", value: user?.fullName },
              { icon: Phone, label: "الهاتف", value: user?.phone },
              { icon: MapPin, label: "المحافظة", value: user?.governorate },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 p-3 bg-white/5 rounded-xl">
                <Icon className="w-5 h-5 text-primary/70 shrink-0" />
                <div>
                  <div className="text-xs text-white/40">{label}</div>
                  <div className="text-white font-medium">{value || "—"}</div>
                </div>
              </div>
            ))}
            <button
              onClick={() => setEditing(true)}
              className="w-full mt-4 bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
            >
              تعديل البيانات
            </button>
          </div>
        )}
      </div>

      {/* Study Progress */}
      <div className="glass-panel rounded-3xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-accent" />
          تتبع المجهود الدراسي
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-accent/10 border border-accent/20 rounded-2xl p-4 text-center">
            <Award className="w-8 h-8 text-accent mx-auto mb-2" />
            <div className="text-accent font-bold text-lg">مبتدئ</div>
            <div className="text-white/50 text-xs">مستواك الحالي</div>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 text-center">
            <Target className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <div className="text-blue-400 font-bold text-lg">0%</div>
            <div className="text-white/50 text-xs">نسبة الإنجاز</div>
          </div>
        </div>
        <p className="text-white/40 text-sm text-center mt-4">
          ابدأ في المذاكرة لتتبع مجهودك الدراسي
        </p>
      </div>
    </div>
  );
}
