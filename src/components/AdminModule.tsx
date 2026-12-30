import React, { useEffect, useState } from 'react';
import { UserCog } from 'lucide-react';
import type { LanguageCode, UserProfile, UserRole } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';

export const AdminModule: React.FC<{ lang: LanguageCode }> = ({ lang }) => {
  const t = TRANSLATIONS[lang];
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [notice, setNotice] = useState('');

  const loadUsers = async () => {
    try {
      const res = await apiRequest<{ users: UserProfile[] }>('/api/admin/users');
      setUsers(res.users);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const updateRole = async (id: string, role: UserRole) => {
    await apiRequest(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    setNotice('User role permissions updated.');
    await loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          {t.dashboards.adminTitle}
        </h1>
        <p className="text-sm text-[#4B594F] mt-1">
          Manage citizen science contributors, extension officers, and researcher permissions across districts.
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-sm text-[#1B4332]">
          {notice}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#1B4332] flex items-center gap-2">
          <UserCog className="w-5 h-5 text-[#2D6A4F]" />
          <span>Registered Users & Role Governance ({users.length})</span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1B4332]/15 text-[#4B594F]">
              <tr>
                <th className="py-2.5 pr-3">Name</th>
                <th className="py-2.5 pr-3">Location</th>
                <th className="py-2.5 pr-3">Language</th>
                <th className="py-2.5 pr-3">Crops</th>
                <th className="py-2.5">Role Assignment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B4332]/10">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-3 font-semibold text-[#1B4332]">
                    {u.fullName}
                    {u.isSample && (
                      <div className="text-[11px] font-normal text-[#6B4F35]">Sample Account</div>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    {u.village}, {u.district}, {u.state}
                  </td>
                  <td className="py-3 pr-3 uppercase font-mono">{u.preferredLanguage}</td>
                  <td className="py-3 pr-3 text-[#4B594F]">{u.cropsCultivated.join(', ')}</td>
                  <td className="py-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateRole(u.id, e.target.value as UserRole)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE] text-xs font-medium"
                    >
                      <option value="farmer">Farmer</option>
                      <option value="extension">Extension Professional</option>
                      <option value="researcher">Agricultural Researcher</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
