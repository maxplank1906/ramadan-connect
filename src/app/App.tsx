import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { Loading } from "../components/ui/Loading";
import { AppLayout } from "./AppLayout";
import { HomePage } from "../features/home/HomePage";
import { InitiativesPage } from "../features/initiatives/InitiativesPage";
import { RequireAuth, RequireRole } from "../features/auth/RouteGuards";
import { AboutPage } from "../pages/AboutPage";
import { HowItWorksPage } from "../pages/HowItWorksPage";
import { NotFoundPage } from "../pages/NotFoundPage";

const SignUpPage = lazy(async () => {
  const module = await import("../features/auth/pages/SignUpPage");
  return { default: module.SignUpPage };
});
const LoginPage = lazy(async () => {
  const module = await import("../features/auth/pages/LoginPage");
  return { default: module.LoginPage };
});
const ForgotPasswordPage = lazy(async () => {
  const module = await import("../features/auth/pages/ForgotPasswordPage");
  return { default: module.ForgotPasswordPage };
});
const PasswordResetPage = lazy(async () => {
  const module = await import("../features/auth/pages/PasswordResetPage");
  return { default: module.PasswordResetPage };
});
const ProfileSetupPage = lazy(async () => {
  const module = await import("../features/auth/pages/ProfileSetupPage");
  return { default: module.ProfileSetupPage };
});
const DashboardHomePage = lazy(async () => {
  const module = await import("../features/auth/pages/DashboardHomePage");
  return { default: module.DashboardHomePage };
});
const DonorDashboardPage = lazy(async () => {
  const module = await import("../features/auth/pages/DonorDashboardPage");
  return { default: module.DonorDashboardPage };
});
const VolunteerDashboardPage = lazy(async () => {
  const module = await import("../features/auth/pages/VolunteerDashboardPage");
  return { default: module.VolunteerDashboardPage };
});
const OrganizerDashboardPage = lazy(async () => {
  const module = await import("../features/auth/pages/OrganizerDashboardPage");
  return { default: module.OrganizerDashboardPage };
});
const AdminDashboardPage = lazy(async () => {
  const module = await import("../features/auth/pages/AdminDashboardPage");
  return { default: module.AdminDashboardPage };
});

const MyGivingPage = lazy(async () => {
  const module = await import("../features/giving/MyGivingPage");
  return { default: module.MyGivingPage };
});
const ReceiptPage = lazy(async () => {
  const module = await import("../features/giving/MyGivingPage");
  return { default: module.ReceiptPage };
});

const FoodRescuePage = lazy(async () => {
  const module = await import("../features/foodRescue/FoodRescuePage");
  return { default: module.FoodRescuePage };
});

const CampaignDetailPage = lazy(async () => {
  const module = await import("../features/campaigns/CampaignDetailPage");
  return { default: module.CampaignDetailPage };
});

function JoinRedirect() {
  const { search } = useLocation();
  return <Navigate replace to={`/sign-up${search}`} />;
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><Loading label="Loading page..." /></div>}>
        <Routes>
          <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="initiatives" element={<InitiativesPage />} />
          <Route path="campaigns/:campaignId" element={<CampaignDetailPage />} />
          <Route path="food-rescue" element={<FoodRescuePage />} />
          <Route path="how-it-works" element={<HowItWorksPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="sign-in" element={<LoginPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="sign-up" element={<SignUpPage />} />
          <Route path="join" element={<JoinRedirect />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="password-reset" element={<PasswordResetPage />} />
          <Route element={<RequireAuth />}>
            <Route path="profile-setup" element={<ProfileSetupPage />} />
            <Route path="dashboard" element={<DashboardHomePage />} />
            <Route element={<RequireRole role="donor" />}>
              <Route path="donor" element={<DonorDashboardPage />} />
            </Route>
            <Route element={<RequireRole role="volunteer" />}>
              <Route path="volunteer" element={<VolunteerDashboardPage />} />
            </Route>
            <Route path="my-giving" element={<MyGivingPage />} />
            <Route path="receipts/:reference" element={<ReceiptPage />} />
            <Route element={<RequireRole role="organizer" />}>
              <Route path="organizer" element={<OrganizerDashboardPage />} />
              <Route path="campaigns/new" element={<Navigate replace to="/organizer" />} />
            </Route>
            <Route element={<RequireRole role="admin" />}>
              <Route path="admin" element={<AdminDashboardPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
