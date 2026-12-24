import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ADMIN_ROLE_DEFINITIONS, STAFF_ROLES } from '../data/adminRoles';
import type { StaffAccount, StaffRole } from '../types/books';

interface AdminTeamManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

export function AdminTeamManager({ adminToken, onUnauthorized }: AdminTeamManagerProps) {
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add new staff form
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<StaffRole>('sales');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);

  // Per-row action state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<StaffAccount | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  const flashSuccess = (msg: string) => {
    setSuccessMsg(msg);
    window.setTimeout(() => setSuccessMsg((prev) => (prev === msg ? null : prev)), 4500);
  };

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/staff', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { staff?: StaffAccount[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load team accounts.');
      }
      setStaff(data.staff ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch team accounts.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, onUnauthorized]);

  useEffect(() => {
    void fetchStaff();
  }, [fetchStaff]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setCreating(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          role,
          password,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        member?: StaffAccount;
        staff?: StaffAccount[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to create team member account.');
      }
      setStaff(data.staff ?? []);
      setFullName('');
      setUsername('');
      setPassword('');
      setRole('sales');
      flashSuccess(
        `Created ${ADMIN_ROLE_DEFINITIONS[role].shortLabel} login for ${data.member?.fullName || username.trim()}. Share their username & password privately.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create staff account.');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateMember = async (
    member: StaffAccount,
    patch: { role?: StaffRole; active?: boolean; newPassword?: string }
  ) => {
    setBusyId(member.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/staff/${encodeURIComponent(member.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { staff?: StaffAccount[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update staff member.');
      }
      setStaff(data.staff ?? []);
      if (patch.newPassword) {
        flashSuccess(`Password reset for ${member.fullName}. Any old session has been signed out.`);
        setResetTarget(null);
        setNewPassword('');
      } else if (patch.role) {
        flashSuccess(
          `${member.fullName} moved to ${ADMIN_ROLE_DEFINITIONS[patch.role].label}. They will need to sign in again.`
        );
      } else if (patch.active === false) {
        flashSuccess(`${member.fullName}'s account has been paused immediately.`);
      } else if (patch.active === true) {
        flashSuccess(`${member.fullName}'s account is now active again.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMember = async (member: StaffAccount) => {
    setBusyId(member.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/staff/${encodeURIComponent(member.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { staff?: StaffAccount[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not remove staff member.');
      }
      setStaff(data.staff ?? []);
      setConfirmDeleteId(null);
      flashSuccess(`Removed ${member.fullName} from team access.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = staff.filter((s) => s.active).length;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1890ff] to-[#4f46e5] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Team &amp; Department Access Control
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Create individual logins for your <strong>Finance</strong>,{' '}
              <strong>Procurement</strong>, and <strong>Sales</strong> staff. Permissions are
              strictly enforced on both the dashboard and the server—pausing, editing, or resetting
              a password signs out their old session immediately.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-100 text-xs font-bold text-blue-800">
            {activeCount} Active / {staff.length} Total Staff
          </div>
          <button
            type="button"
            onClick={() => void fetchStaff()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {error && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl px-4 py-3 flex items-center justify-between gap-2"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-rose-500 hover:text-rose-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-xl px-4 py-3 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Department Permissions Legend */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {STAFF_ROLES.map((r) => {
          const def = ADMIN_ROLE_DEFINITIONS[r];
          return (
            <div
              key={r}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${def.badgeClass}`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    {def.label}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-3">{def.summary}</p>
                <ul className="space-y-1.5">
                  {def.rights.map((line) => (
                    <li key={line} className="text-[11px] text-slate-600 flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Staff Member Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#1890ff]" />
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Add New Team Member
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label htmlFor="staff-fullname" className="block text-[11px] font-bold text-slate-600 mb-1">
              Full Name
            </label>
            <input
              id="staff-fullname"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ayesha Khan"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
            />
          </div>

          <div>
            <label htmlFor="staff-username" className="block text-[11px] font-bold text-slate-600 mb-1">
              Login Email or Username
            </label>
            <input
              id="staff-username"
              type="text"
              required
              minLength={3}
              maxLength={120}
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. finance@naimal.pk"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
            />
          </div>

          <div>
            <label htmlFor="staff-role" className="block text-[11px] font-bold text-slate-600 mb-1">
              Department Rights
            </label>
            <select
              id="staff-role"
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
            >
              <option value="finance">Finance Department</option>
              <option value="procurement">Procurement Department</option>
              <option value="sales">Sales Department</option>
            </select>
          </div>

          <div>
            <label htmlFor="staff-password" className="block text-[11px] font-bold text-slate-600 mb-1">
              Temporary Password
            </label>
            <div className="relative">
              <input
                id="staff-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                maxLength={128}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full pl-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-slate-500">
            Staff sign in at the same <strong>Admin Dashboard</strong> screen using their username/email
            and password. Passwords are stored securely as salted hashes.
          </p>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 shadow-xs"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{creating ? 'Creating Account...' : 'Create Staff Login'}</span>
          </button>
        </div>
      </form>

      {/* Staff Members List */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4">
        <h3 className="text-sm sm:text-base font-bold text-slate-900">
          Team Members ({staff.length})
        </h3>

        {loading && staff.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">Loading team accounts...</p>
        ) : staff.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">No staff accounts created yet</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Use the form above to add logins for Finance, Procurement, or Sales staff.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Staff Member</th>
                  <th className="py-2.5 pr-3">Login ID</th>
                  <th className="py-2.5 pr-3">Department</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((member) => {
                  const isBusy = busyId === member.id;
                  const roleDef = ADMIN_ROLE_DEFINITIONS[member.role];
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-bold text-slate-900 whitespace-nowrap">
                        {member.fullName}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {member.username}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <select
                          aria-label={`Change department for ${member.fullName}`}
                          value={member.role}
                          disabled={isBusy}
                          onChange={(e) =>
                            void handleUpdateMember(member, { role: e.target.value as StaffRole })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-60 ${roleDef.badgeClass}`}
                        >
                          <option value="finance">Finance</option>
                          <option value="procurement">Procurement</option>
                          <option value="sales">Sales</option>
                        </select>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            member.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {member.active ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleUpdateMember(member, { active: !member.active })
                            }
                            title={member.active ? 'Pause access' : 'Resume access'}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-60 ${
                              member.active
                                ? 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            {member.active ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5" />
                                <span>Pause</span>
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setResetTarget(member);
                              setNewPassword('');
                              setShowResetPassword(false);
                            }}
                            title="Reset password"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer disabled:opacity-60"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Reset</span>
                          </button>

                          {confirmDeleteId === member.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteMember(member)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(member.id)}
                              aria-label={`Remove ${member.fullName}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-60"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inline Reset Password Modal */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Reset password for ${resetTarget.fullName}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xl">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-gold-400" />
                <h3 className="text-sm font-bold">Reset Staff Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                aria-label="Close modal"
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleUpdateMember(resetTarget, { newPassword });
              }}
              className="p-5 space-y-4"
            >
              <p className="text-xs text-slate-600">
                Set a new password for <strong>{resetTarget.fullName}</strong> (
                <span className="font-mono">{resetTarget.username}</span>). Their current session
                will be signed out immediately.
              </p>

              <div>
                <label
                  htmlFor="reset-staff-password"
                  className="block text-[11px] font-bold text-slate-700 mb-1"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="reset-staff-password"
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((p) => !p)}
                    aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showResetPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === resetTarget.id || newPassword.length < 6}
                  className="px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {busyId === resetTarget.id ? 'Saving...' : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
