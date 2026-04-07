import React from 'react';
import { RoomRole, Permission, ROLE_PERMISSIONS } from '@/src/types';
import { X, ShieldCheck } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';

interface RolePermissionsManagerProps {
  onClose: () => void;
}

export default function RolePermissionsManager({ onClose }: RolePermissionsManagerProps) {
  const [permissions, setPermissions] = React.useState<Record<RoomRole, Permission[]>>(ROLE_PERMISSIONS);
  const [selectedRole, setSelectedRole] = React.useState<RoomRole>(RoomRole.ADMIN);

  const togglePermission = (role: RoomRole, permission: Permission) => {
    setPermissions(prev => {
      const current = prev[role] || [];
      const updated = current.includes(permission)
        ? current.filter(p => p !== permission)
        : [...current, permission];
      return { ...prev, [role]: updated };
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-3xl w-full max-w-2xl p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black flex items-center gap-2">
            <ThreeDIcon icon={ShieldCheck} size={24} color="accent" />
            تخصيص صلاحيات الرتب
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <ThreeDIcon icon={X} size={20} color="white" />
          </button>
        </div>

        <div className="flex gap-4 mb-6">
          {Object.values(RoomRole).map(role => (
            <button
              key={role}
              onClick={() => setSelectedRole(role)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-bold transition-all",
                selectedRole === role ? "bg-accent text-white" : "bg-gray-100 text-gray-600"
              )}
            >
              {role}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
          {Object.values(Permission).map(permission => (
            <button
              key={permission}
              onClick={() => togglePermission(selectedRole, permission)}
              className={cn(
                "p-3 rounded-xl border text-sm font-bold flex items-center justify-between transition-all",
                (permissions[selectedRole] || []).includes(permission)
                  ? "bg-accent/10 border-accent text-accent"
                  : "bg-gray-50 border-gray-100 text-gray-600"
              )}
            >
              {permission}
              {(permissions[selectedRole] || []).includes(permission) && <Check size={16} />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Check({ size }: { size: number }) {
  return <div className="w-4 h-4 bg-accent rounded-full flex items-center justify-center text-white font-black text-[10px]">✓</div>;
}
