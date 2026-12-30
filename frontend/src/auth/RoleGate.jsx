import { useAuth } from './AuthProvider';

export default function RoleGate({ roles, children, fallback = null }) {
  const { user } = useAuth();
  return roles.includes(user?.role) ? children : fallback;
}
