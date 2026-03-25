import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import WritePerspective from "./pages/WritePerspective";
import JudgmentResult from "./pages/JudgmentResult";
import CaseHistory from "./pages/CaseHistory";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";
import MonthlyReport from "./pages/MonthlyReport";
import Premium from "./pages/Premium";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";
import LiveVerdikt from "./pages/LiveVerdikt";
import MutualReview from "./pages/MutualReview";
import SharePage from "./pages/SharePage";
import InstallPrompt from "./components/InstallPrompt";
import JudgeVideoPreloader from "./components/JudgeVideoPreloader";
import AdminLayout from "./components/admin/AdminLayout";
import AdminOverview from "./components/admin/AdminOverview";
import AdminUsers from "./components/admin/AdminUsers";
import AdminCases from "./components/admin/AdminCases";
import AdminFeedback from "./components/admin/AdminFeedback";
import AdminApiUsage from "./components/admin/AdminApiUsage";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <JudgeVideoPreloader />
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/case/:token/side/:side" element={<WritePerspective />} />
                  <Route path="/case/:token/review" element={<MutualReview />} />
                  <Route path="/case/:token/result" element={<JudgmentResult />} />
                  <Route path="/history" element={<CaseHistory />} />
                  <Route path="/report" element={<MonthlyReport />} />
                  <Route path="/premium" element={<Premium />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/live" element={<LiveVerdikt />} />
                  <Route path="/share/:token" element={<SharePage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminOverview />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="cases" element={<AdminCases />} />
                    <Route path="feedback" element={<AdminFeedback />} />
                    <Route path="api-usage" element={<AdminApiUsage />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
              <InstallPrompt />
            </TooltipProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
