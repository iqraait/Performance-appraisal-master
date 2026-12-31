// Shared helper to check granular module & sub-page privileges without altering default role flows.

export const ALL_PRIVILEGE_PAGES = [
  'dashboard',
  'appraisal_form',
  'my_appraisals',
  'employee_master',
  'department_master',
  'location_master',
  'incentive_master',
  'user_privileges',
  'training_directory',
  'trainee_assessment',
  'internship_students',
  'internship_fee_structures',
  'internship_fee_collection',
  'internship_reports',
  'internship_cancel_approve',
  'internship_refund_approve',
  'appraisal_report',
  'incentive_report',
];

export const PAGE_ROUTES = {
  dashboard: '/',
  appraisal_form: '/appraise',
  my_appraisals: '/appraise?tab=list',
  employee_master: '/employees',
  department_master: '/departments',
  location_master: '/locations',
  incentive_master: '/incentives',
  user_privileges: '/user-privileges',
  training_directory: '/training',
  trainee_assessment: '/trainee-assessment',
  internship_students: '/internship?tab=students',
  internship_fee_structures: '/internship?tab=fee-structures',
  internship_fee_collection: '/internship?tab=fee-collection',
  internship_reports: '/internship?tab=reports',
  internship_cancel_approve: '/internship?tab=approvals',
  internship_refund_approve: '/internship?tab=approvals',
  appraisal_report: '/reports',
  incentive_report: '/reports?tab=incentives',
};

/**
 * Returns whether `user` can access the given `pageKey`.
 * - Superusers always have full access to all pages.
 * - If user has custom privileges (`user.privileges?.is_custom === true`), ONLY pages in `allowed_pages` are allowed.
 * - Otherwise preserves existing default role behavior (`superuser`/`staff` vs `department_admin` vs `employee`).
 */
export function hasPageAccess(user, pageKey) {
  if (!user) return false;
  if (user.is_superuser || user.role === 'superuser') return true;

  if (user.privileges && user.privileges.is_custom) {
    const allowed = Array.isArray(user.privileges.allowed_pages) ? user.privileges.allowed_pages : [];
    return allowed.includes(pageKey);
  }

  const isSuperOrStaff = Boolean(user.is_staff && user.role !== 'department_admin');
  const isDeptAdmin = user.role === 'department_admin';
  const isAdmin = isSuperOrStaff || isDeptAdmin;

  switch (pageKey) {
    case 'dashboard':
    case 'appraisal_report':
    case 'incentive_report':
      return isAdmin;
    case 'appraisal_form':
    case 'my_appraisals':
      return true;
    case 'employee_master':
    case 'department_master':
    case 'location_master':
    case 'incentive_master':
    case 'training_directory':
    case 'trainee_assessment':
    case 'internship_students':
    case 'internship_fee_structures':
    case 'internship_fee_collection':
    case 'internship_reports':
      return isSuperOrStaff;
    case 'internship_cancel_approve':
    case 'internship_refund_approve':
    case 'user_privileges':
      return Boolean(user.is_superuser || user.role === 'superuser');
    default:
      return isSuperOrStaff;
  }
}

export function hasAnyPageAccess(user, pageKeys = []) {
  return pageKeys.some((k) => hasPageAccess(user, k));
}

export function getFirstAccessibleRoute(user) {
  for (const key of ALL_PRIVILEGE_PAGES) {
    if (hasPageAccess(user, key)) {
      return PAGE_ROUTES[key] || '/';
    }
  }
  return '/appraise';
}
