// M-047 사용자 목록 · 상세를 주소로 나눈다(/admin/users · /admin/users/:id) — 새로고침 · 뒤로 가기가 화면을 지킨다.
// 목록 줄 · 상세 「사용자 목록」은 LDS 링크(RouterLink)로 옮겨 다닌다.
import { useParams } from 'react-router-dom';

import AdminUserDetail from '../components/admin/AdminUserDetail';
import AdminUserManagement from '../components/admin/AdminUserManagement';

export function AdminUserList() {
  return <AdminUserManagement />;
}

export function AdminUserPage() {
  const { id } = useParams();
  return <AdminUserDetail userId={Number(id)} />;
}
