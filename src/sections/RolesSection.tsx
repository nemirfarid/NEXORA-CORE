import React, { useState } from 'react';
import { Check, Lock, ShieldCheck } from 'lucide-react';
import { SectionHeader } from '../components/ui/FeedbackBlocks';
import type { TranslationDictionary } from '../i18n/translations';
import type { LanguageCode, RoleDefinition } from '../types/kernel';

interface RolesSectionProps {
  roles: RoleDefinition[];
  language: LanguageCode;
  t: TranslationDictionary;
}

export const RolesSection: React.FC<RolesSectionProps> = ({
  roles,
  language,
  t,
}) => {
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id ?? '');
  const activeRole = roles.find((r) => r.id === selectedRoleId) ?? roles[0];

  const renderBooleanCell = (value: boolean, forceDenied = false) => {
    if (forceDenied || !value) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[#A6A29A]">
          <Lock className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
          <span>{t.roles.denied}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[#F5F3EE]">
        <Check className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
        <span>{t.roles.allowed}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader title={t.roles.title} subtitle={t.roles.subtitle} />

      <div className="flex items-start gap-3 rounded-lg border border-[#2B2B31] bg-[#18181B] px-4 py-3 text-xs text-[#A6A29A]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
        <span>{t.roles.mockupNotice}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Role List */}
        <div className="space-y-2 lg:col-span-4">
          {roles.map((role) => {
            const active = role.id === activeRole?.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setSelectedRoleId(role.id)}
                className={`w-full rounded-lg border p-4 text-start transition-colors ${
                  active
                    ? 'border-[#D4AF37] bg-[#1E1E22]'
                    : 'border-[#2B2B31] bg-[#18181B] hover:border-[#3A3A44]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                    {role.name[language]}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#D4AF37]">
                  {role.appScope}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#A6A29A]">
                  {role.description[language]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Permission Matrix */}
        {activeRole && (
          <div className="rounded-lg border border-[#2B2B31] bg-[#18181B] lg:col-span-8">
            <div className="border-b border-[#2B2B31] px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  {activeRole.name[language]}
                </h2>
                <span className="font-mono text-xs text-[#D4AF37]">
                  {t.roles.scopeLabel}: {activeRole.appScope}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#A6A29A]">
                {t.roles.isolationRuleLabel}: {activeRole.isolationRule[language]}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-[#2B2B31] bg-[#151518] text-[#A6A29A]">
                    <th className="px-5 py-3 text-start font-medium">{t.roles.resourceCol}</th>
                    <th className="px-5 py-3 text-start font-medium">{t.roles.readCol}</th>
                    <th className="px-5 py-3 text-start font-medium">{t.roles.writeCol}</th>
                    <th className="px-5 py-3 text-start font-medium">{t.roles.exportCol}</th>
                    <th className="px-5 py-3 text-start font-medium">{t.roles.crossAppCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2B31]">
                  {activeRole.permissions.map((perm) => (
                    <tr key={perm.resource} className="h-11 hover:bg-[#202024]">
                      <td className="px-5 py-3 font-mono text-[#F5F3EE] whitespace-nowrap">
                        {perm.resource}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        {renderBooleanCell(perm.read)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        {renderBooleanCell(perm.write)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        {renderBooleanCell(perm.export)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        {renderBooleanCell(false, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
