import React from 'react';

interface LotusLineIconProps {
  className?: string;
  strokeWidth?: number;
}

/**
 * Biểu tượng bông sen nét mảnh tối giản (monochrome stroke), không tô màu sặc sỡ.
 * Kế thừa currentColor để dùng chung cho Navbar, trang Đăng nhập và Sidebar Quản trị.
 */
export const LotusLineIcon: React.FC<LotusLineIconProps> = ({
  className = 'h-6 w-6',
  strokeWidth = 1.65,
}) => (
  <svg
    viewBox="0 0 32 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Cánh sen trung tâm */}
    <path
      d="M16 3.5C19.2 8.2 20.4 13.6 18.8 18.8C17.9 20.6 16.9 21.6 16 22.3C15.1 21.6 14.1 20.6 13.2 18.8C11.6 13.6 12.8 8.2 16 3.5Z"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Cánh sen giữa bên trái & bên phải */}
    <path
      d="M12.9 19.6C9.1 17.8 6.8 13.8 7.5 8.6C10.4 9.7 12.5 12.2 13.5 15.6"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19.1 19.6C22.9 17.8 25.2 13.8 24.5 8.6C21.6 9.7 19.5 12.2 18.5 15.6"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Cánh sen ngoài mở rộng nhẹ */}
    <path
      d="M13.6 21.8C8.3 21.8 4.4 19.3 2.8 15C5.6 14.4 8.2 15.1 10.3 16.9"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M18.4 21.8C23.7 21.8 27.6 19.3 29.2 15C26.4 14.4 23.8 15.1 21.7 16.9"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Nét chân mặt nước tối giản */}
    <path
      d="M8.5 24.8C11 25.6 13.5 26 16 26C18.5 26 21 25.6 23.5 24.8"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

interface LotusLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: {
    wrapper: 'gap-1.5',
    icon: 'h-[20px] w-[23px]',
    text: 'text-[22px]',
  },
  md: {
    wrapper: 'gap-2',
    icon: 'h-[24px] w-[27px]',
    text: 'text-[26px]',
  },
  lg: {
    wrapper: 'gap-2.5',
    icon: 'h-[28px] w-[32px]',
    text: 'text-[31px]',
  },
} as const;

/**
 * Logo nhận diện chuẩn duy nhất toàn hệ thống LotusShop:
 * Icon bông sen nét mảnh màu đen + chữ "lotus" viết thường in đậm có gạch chân ngắn dưới chữ "o".
 */
export const LotusLogo: React.FC<LotusLogoProps> = ({ size = 'md', className = '' }) => {
  const s = SIZE_MAP[size];

  return (
    <span
      className={`lotus-brand inline-flex select-none items-center text-[#111827] ${s.wrapper} ${className}`}
    >
      <LotusLineIcon className={`shrink-0 ${s.icon}`} strokeWidth={1.7} />
      <span
        className={`font-display font-bold lowercase leading-none tracking-[-0.045em] ${s.text}`}
      >
        l<span className="petal-o">o</span>tus
      </span>
    </span>
  );
};
