import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider } from "next-themes";
import { GoogleOAuthProvider } from "@react-oauth/google";

// Pages
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import StudentHome from "@/pages/StudentHome";
import CourseDetail from "@/pages/CourseDetail";
import PaymentFlow from "@/pages/PaymentFlow";
import LessonPage from "@/pages/LessonPage";
import CompetitionPage from "@/pages/CompetitionPage";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminPayments from "@/pages/admin/AdminPayments";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminContent from "@/pages/admin/AdminContent";
import AdminPaymentMethods from "@/pages/admin/AdminPaymentMethods";
import OrderTracking from "@/pages/OrderTracking";
import InfoPage from "@/pages/InfoPage";
import SavedQuestionsQuizPage from "@/pages/SavedQuestionsQuizPage";
import NotFound from "@/pages/not-found";
import { PWAInstallModal } from "@/components/PWAInstallModal";
import { usePWAInstall } from "@/hooks/use-pwa-install";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/home" component={StudentHome} />
      <Route path="/courses/:id" component={CourseDetail} />
      <Route path="/payment/:courseId" component={PaymentFlow} />
      <Route path="/lessons/:id" component={LessonPage} />
      <Route path="/competitions/:id" component={CompetitionPage} />
      <Route path="/my-orders" component={OrderTracking} />
      <Route path="/info/:slug" component={InfoPage} />
      <Route path="/quiz/saved" component={SavedQuestionsQuizPage} />
      
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/payments" component={AdminPayments} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/content" component={AdminContent} />
      <Route path="/admin/payment-methods" component={AdminPaymentMethods} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

const GOOGLE_CLIENT_ID = "88790689864-vh31oqjca7r6c13lt14ctp5oav2225gn.apps.googleusercontent.com";

function PWAWrapper() {
  const { showModal, install, dismiss } = usePWAInstall();
  return <PWAInstallModal show={showModal} onInstall={install} onDismiss={dismiss} />;
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <AuthProvider>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                <Router />
              </WouterRouter>
            </AuthProvider>
            <Toaster />
            <PWAWrapper />
          </TooltipProvider>
        </QueryClientProvider>
      </GoogleOAuthProvider>
    </ThemeProvider>
  );
}

export default App;
