export function dashboardPath(role) {
  if (role === 'agent') return '/agent';
  if (role === 'admin') return '/admin';
  return '/customer';
}
