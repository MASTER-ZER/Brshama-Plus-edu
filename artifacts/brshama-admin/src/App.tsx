import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { AdminAuthProvider } from "@/hooks/use-admin-auth";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Users from "@/pages/Users";
import Payments from "@/pages/Payments";
import Content from "@/pages/Content";
import PaymentMethods from "@/pages/PaymentMethods";
import Competitions from "@/pages/Competitions";
import AdminManagement from "@/pages/AdminManagement";
import Coupons from "@/pages/Coupons";
import Settings from "@/pages/Settings";
import SocialModeration from "@/pages/SocialModeration";
import Suggestions from "@/pages/Suggestions";
import PlatformMessages from "@/pages/PlatformMessages";
import FinancialReports from "@/pages/FinancialReports";
import FAQ from "@/pages/FAQ";
import StaticPages from "@/pages/StaticPages";
import GradeLinks from "@/pages/GradeLinks";
import Polls from "@/pages/Polls";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={Dashboard} />
      <Route path="/payments" component={Payments} />
      <Route path="/users" component={Users} />
      <Route path="/content" component={Content} />
      <Route path="/payment-methods" component={PaymentMethods} />
      <Route path="/competitions" component={Competitions} />
      <Route path="/admins" component={AdminManagement} />
      <Route path="/coupons" component={Coupons} />
      <Route path="/settings" component={Settings} />
      <Route path="/social" component={SocialModeration} />
      <Route path="/suggestions" component={Suggestions} />
      <Route path="/messages" component={PlatformMessages} />
      <Route path="/financial-reports" component={FinancialReports} />
      <Route path="/faq" component={FAQ} />
      <Route path="/static-pages" component={StaticPages} />
      <Route path="/grade-links" component={GradeLinks} />
      <Route path="/polls" component={Polls} />
    </Switch>
  );
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <AdminAuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </AdminAuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
