import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import StarBackground from "@/components/StarBackground";

// Pages
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import StudentHome from "@/pages/StudentHome";
import CourseDetail from "@/pages/CourseDetail";
import PaymentFlow from "@/pages/PaymentFlow";
import LessonPage from "@/pages/LessonPage";
import StudentSubscriptions from "@/pages/StudentSubscriptions";
import StudentProfile from "@/pages/StudentProfile";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminPayments from "@/pages/admin/AdminPayments";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminContent from "@/pages/admin/AdminContent";
import AdminPaymentMethods from "@/pages/admin/AdminPaymentMethods";
import GoogleCallback from "@/pages/GoogleCallback";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/home" component={StudentHome} />
      <Route path="/courses/:id" component={CourseDetail} />
      <Route path="/payment/:courseId/:unitId" component={PaymentFlow} />
      <Route path="/payment/:courseId" component={PaymentFlow} />
      <Route path="/lessons/:id" component={LessonPage} />
      <Route path="/subscriptions" component={StudentSubscriptions} />
      <Route path="/profile" component={StudentProfile} />
      <Route path="/auth/google/callback" component={GoogleCallback} />

      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/payments" component={AdminPayments} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/content" component={AdminContent} />
      <Route path="/admin/payment-methods" component={AdminPaymentMethods} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

const EDU_SYMBOLS = ["📐", "∑", "π", "⚗️", "🔭", "∞", "⚛️", "📚"];

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <StarBackground />
          {EDU_SYMBOLS.map((sym, i) => (
            <span key={i} className="edu-float">{sym}</span>
          ))}
          <div style={{ position: "relative", zIndex: 2 }}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
          </div>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
