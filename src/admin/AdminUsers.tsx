// M-047 사용자 목록 · 상세를 주소로 나눈다(/admin/users · /admin/users/:id) — 새로고침 · 뒤로 가기가 화면을 지킨다.
import { useNavigate, useParams } from 'react-router-dom';

import AdminUserDetail from '../components/admin/AdminUserDetail';
import AdminUserManagement from '../components/admin/AdminUserManagement';
import { adminPath } from './nav';

export function AdminUserList() {
  const navigate = useNavigate();
  return <AdminUserManagement onSelectUser={(id) => navigate(`${adminPath('users')}/${id}`)} />;
}

export function AdminUserPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  return <AdminUserDetail userId={Number(id)} onBack={() => navigate(adminPath('users'))} />;
}
