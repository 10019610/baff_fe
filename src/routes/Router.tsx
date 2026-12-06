import { Routes, Route } from 'react-router-dom';
import Layout from '../layouts/Layout';
import GoalsPage from '../pages/GoalsPage.tsx';
import WeightTrackerPage from '../pages/WeightTrackerPage.tsx';
import PrivateRoute from './PrivateRoute.tsx';
import AdminRoute from './AdminRoute.tsx';
import LoginPage from '../pages/LoginPage.tsx';
import OAuthPage from '../pages/OAuthPage.tsx';
import ProfilePage from '../pages/ProfilePage.tsx';
import AnalyticsPage from '../pages/AnalyticsPage.tsx';
import DashboardPage from '../pages/DashboardPage.tsx';
import BattlePage from '../pages/BattlePage.tsx';
import InvitePage from '../pages/InvitePage.tsx';
import LoginErrorPage from '../pages/LoginErrorPage.tsx';
import { WithdrawalPage } from '../pages/WithdrawalPage.tsx';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage.tsx';
import { TermsPage } from '../pages/TermsPage.tsx';
import InquiryPage from '../pages/InquiryPage.tsx';
import InquiryCreatePage from '../pages/InquiryCreatePage.tsx';
import InquiryDetailPage from '../pages/InquiryDetailPage.tsx';
import ReviewPage from '../pages/ReviewPage.tsx';
import AccountLinkStartPage from '../pages/AccountLinkStartPage.tsx';
import { adminRoutes } from '../admin/adminRoutes.tsx';

const Router = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/login/error=auth_failed" element={<LoginErrorPage />} />
      {/* M-047 어드민 — 사용자 Layout 밖 · 로그인 → 어드민 검사 뒤 어드민 공통 틀 */}
      <Route element={<PrivateRoute />}>
        <Route element={<AdminRoute />}>{adminRoutes}</Route>
      </Route>
      <Route element={<Layout />}>
        <Route
          path="/user/oauth-response/:token/:expirationTime"
          element={<OAuthPage />}
        />
        {/* 초대 링크 전용 페이지 (PrivateRoute 밖) */}
        <Route path="/invite" element={<InvitePage />} />

        {/* 토스 계정 연결 시작 페이지 (비로그인 접근 가능 - S3 Phase 3) */}
        <Route path="/account/link-toss" element={<AccountLinkStartPage />} />

        <Route element={<PrivateRoute />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/weightTracker" element={<WeightTrackerPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/battle" element={<BattlePage />} />
          <Route path="/battle/*" element={<BattlePage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/review/:id" element={<ReviewPage />} />
          <Route path="/inquiry" element={<InquiryPage />} />
          <Route path="/inquiry/create" element={<InquiryCreatePage />} />
          <Route path="/inquiry/:inquiryId" element={<InquiryDetailPage />} />
          <Route path="/user">
            <Route path="profile/:userId" element={<ProfilePage />} />
            <Route path="withdrawal" element={<WithdrawalPage />} />
          </Route>
        </Route>

        <Route path="/legal">
          <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="terms" element={<TermsPage />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default Router;
