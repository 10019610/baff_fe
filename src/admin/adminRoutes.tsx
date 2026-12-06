// M-047 어드민 주소 — 메뉴마다 /admin/<메뉴> · 화면은 따로 불러온다(React.lazy · 사용자 화면 번들에 LDS · 어드민이 들어가지 않게).
import { lazy, Suspense } from 'react';
import { Navigate, Route } from 'react-router-dom';

import { ADMIN_HOME, adminPath } from './nav';

const AdminLayout = lazy(() => import('./AdminLayout'));
const Overview = lazy(() => import('../components/admin/AdminOverview'));
const AdStrategy = lazy(() => import('../components/admin/AdminAdStrategyManagement'));
const UserList = lazy(() => import('./AdminUsers').then((m) => ({ default: m.AdminUserList })));
const UserPage = lazy(() => import('./AdminUsers').then((m) => ({ default: m.AdminUserPage })));
const Inquiries = lazy(() => import('../components/admin/AdminInquiryManagement'));
const Battles = lazy(() => import('../components/admin/AdminBattleManagement'));
const Reviews = lazy(() => import('../components/admin/AdminReviewManagement'));
const Notices = lazy(() => import('../components/admin/AdminNoticeManagement'));
const History = lazy(() => import('../components/admin/AdminHistoryManagement'));
const Rewards = lazy(() => import('../components/admin/AdminRewardManagement'));
const Ads = lazy(() => import('../components/admin/AdminAdWatchManagement'));
const Ai = lazy(() => import('../components/admin/AdminAiManagement'));
const SmartPush = lazy(() => import('../components/admin/AdminSmartPushManagement'));

const home = <Navigate to={adminPath(ADMIN_HOME)} replace />;

/** Router 의 PrivateRoute → AdminRoute 안에 둔다. 사용자 Layout 밖이다. */
export const adminRoutes = (
  <Route
    path="/admin"
    element={
      <Suspense fallback={null}>
        <AdminLayout />
      </Suspense>
    }
  >
    <Route index element={home} />
    <Route path="dashboard" element={home} />
    <Route path="overview" element={<Overview />} />
    <Route path="ad-strategy" element={<AdStrategy />} />
    <Route path="users" element={<UserList />} />
    <Route path="users/:id" element={<UserPage />} />
    <Route path="inquiries" element={<Inquiries />} />
    <Route path="battles" element={<Battles />} />
    <Route path="reviews" element={<Reviews />} />
    <Route path="notices" element={<Notices />} />
    <Route path="history" element={<History />} />
    <Route path="rewards" element={<Rewards />} />
    <Route path="ads" element={<Ads />} />
    <Route path="ai" element={<Ai />} />
    <Route path="smart-push" element={<SmartPush />} />
    <Route path="*" element={home} />
  </Route>
);
