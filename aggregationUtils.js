/**
 * permissionModel.js
 * Client-side UI gating only — hides/disables upload, delete, and raw-data
 * export controls for 'viewer' role. This is NOT security: a viewer with
 * dev tools open could re-enable buttons. Real enforcement must happen
 * server-side (see backend/middleware/auth.js's requireRole()), which is
 * why every Track A permission check here has a matching Track B API
 * check — never trust this file alone for anything sensitive.
 */
const PERMISSIONS = {
  creator: ['upload', 'delete', 'replace', 'edit_layout', 'manage_users', 'export_raw', 'share'],
  viewer: ['view'],
};

export function can(role, action) {
  return (PERMISSIONS[role] || []).includes(action);
}

export function applyPermissionGates(role) {
  document.querySelectorAll('[data-requires-permission]').forEach((el) => {
    const action = el.dataset.requiresPermission;
    const allowed = can(role, action);
    el.style.display = allowed ? '' : 'none';
    el.disabled = !allowed;
  });
}
