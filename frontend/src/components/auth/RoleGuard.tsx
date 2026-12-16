import React from 'react';
import { ArrowLeft, LogIn, LogOut, ShieldAlert } from 'lucide-react';
import { AuthUser, UserRole } from '../../types';
import { ROLE_DISPLAY_META } from '../../utils/rbacRouter';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  currentUser: AuthUser | null;
  targetAreaLabel: string;
  attemptedPath?: string;
  onGoToValidHome: () => void;
  onRequestLogin: () => void;
  onLogoutAndSwitch?: () => void;
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  allowedRoles,
  currentUser,
  targetAreaLabel,
  attemptedPath,
  onGoToValidHome,
  onRequestLogin,
  onLogoutAndSwitch,
  children,
}) => {
  if (currentUser && allowedRoles.includes(currentUser.role)) {
    return <>{children}</>;
  }

  const currentRoleMeta = currentUser ? ROLE_DISPLAY_META[currentUser.role] : null;

  return (
    <div className="mx-auto my-8 max-w-xl rounded-[28px] border border-[#f3d4e2] bg-white p-8 text-center shadow-[0_20px_60px_rgba(20,18,26,0.06)] sm:p-10">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fff0f6] text-[#d42672] ring-1 ring-[#fbcfe3]">
        <ShieldAlert className="h-8 w-8" />
      </div>

      <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#fff0f6] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#c81e68]">
        {currentUser ? '403 Forbidden • Bảo vệ Phân quyền RBAC' : '401 Unauthorized • Yêu cầu Xác thực'}
      </span>

      <h2 className="mt-3 font-display text-2xl font-medium tracking-[-0.5px] text-[#14121a] sm:text-[26px]">
        Bạn không có quyền truy cập khu vực này
      </h2>

      <p className="mt-2.5 text-sm leading-relaxed text-[#5c5966]">
        {currentUser ? (
          <>
            Phân hệ <strong className="font-semibold text-[#14121a]">{targetAreaLabel}</strong>
            {attemptedPath ? (
              <>
                {' '}
                (<code className="rounded bg-[#f5f5f7] px-1.5 py-0.5 font-mono text-xs text-[#c81e68]">{attemptedPath}</code>)
              </>
            ) : null}{' '}
            không nằm trong phạm vi quyền hạn của vai trò hiện tại.
          </>
        ) : (
          <>
            Vui lòng đăng nhập bằng tài khoản hợp lệ để truy cập{' '}
            <strong className="font-semibold text-[#14121a]">{targetAreaLabel}</strong>.
          </>
        )}
      </p>

      {currentUser && currentRoleMeta && (
        <div className="mt-4 rounded-[16px] border border-[#ecebf0] bg-[#f8f8fa] px-4 py-3 text-xs leading-relaxed text-[#3a3745]">
          <p>
            Đang đăng nhập: <strong className="text-[#111827]">{currentUser.fullName}</strong> (
            <code className="font-mono text-[#6D28D9]">@{currentUser.username}</code>)
          </p>
          <p className="mt-0.5">
            Vai trò hiện tại: <strong className="text-[#6D28D9]">{currentRoleMeta.badgeLabel}</strong> — chỉ được phép truy cập{' '}
            <strong className="text-[#111827]">{currentRoleMeta.portalName}</strong>.
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {currentUser && currentRoleMeta ? (
          <>
            <button
              type="button"
              onClick={onGoToValidHome}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111827] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#231f31] sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{currentRoleMeta.homeLabel}</span>
            </button>

            {onLogoutAndSwitch && (
              <button
                type="button"
                onClick={onLogoutAndSwitch}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-[#3a3745] transition hover:border-[#c81e68] hover:bg-[#fff5f8] hover:text-[#c81e68] sm:w-auto"
              >
                <LogOut className="h-4 w-4" />
                <span>Đăng xuất &amp; Đổi tài khoản</span>
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onRequestLogin}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111827] px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#231f31] sm:w-auto"
            >
              <LogIn className="h-4 w-4" />
              <span>Đi tới trang Đăng nhập</span>
            </button>
            <button
              type="button"
              onClick={onGoToValidHome}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-[#3a3745] transition hover:bg-[#f7f7f9] sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Về Cửa hàng</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
