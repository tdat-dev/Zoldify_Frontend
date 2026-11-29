"use client";

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { AuthHeader } from '@/components/auth/AuthHeader';

/**
 * Chọn bộ khung bao quanh nội dung theo route.
 *
 * VÌ SAO KHÔNG DÙNG ROUTE GROUP: `app/(auth)/layout.tsx` chỉ LỒNG THÊM vào
 * layout gốc chứ không thay được nó. Header, Footer và AnnounceBar đang do
 * layout gốc dựng, nên một layout con không có cách nào gỡ chúng ra. Muốn tách
 * hẳn thì phải nhân đôi cả layout gốc (font, provider, metadata) cho nhánh
 * auth — hai bản sẽ lệch nhau ngay lần sửa provider đầu tiên.
 *
 * Nên chỗ quyết định nằm ở đây, một chỗ, đọc được trong mười giây.
 */
const ROUTE_AUTH = ['/login', '/register', '/forgot-password', '/reset-password'];

/**
 * Trang KHÔNG có khung nào cả.
 *
 * /maintenance nói "hệ thống đang bảo trì" mà bên trên vẫn là ô tìm kiếm, nút
 * "Đăng bán", giỏ hàng, và bên dưới là footer đủ liên kết — tự mâu thuẫn với
 * chính thông báo của nó, và mọi liên kết đó đều dẫn vào cái site vừa được
 * tuyên bố là đang đóng.
 */
const ROUTE_BARE = ['/maintenance'];

/**
 * Sang trang mới thì về đầu trang.
 *
 * Next chỉ cuộn tới đầu đoạn trang mới khi nó render lần đầu. Phần lớn trang
 * ở đây là client-fetch: lần render đầu chỉ là một dòng "Đang tải..." thấp,
 * nên Next coi như đã thấy rồi và giữ nguyên vị trí cuộn cũ. Bấm giỏ hàng từ
 * trang chủ đang cuộn sâu thì trình duyệt kẹp xuống tận cuối, chỉ thấy footer
 * và một khoảng trống (02/11). Trước đây chỉ trang chi tiết sản phẩm tự vá
 * riêng; nay làm một chỗ cho mọi trang.
 *
 * Bấm Back/Forward thì KHÔNG cuộn: trình duyệt đang trả người dùng về đúng chỗ
 * cũ, kéo lên đầu là phá việc đó.
 */
function useScrollTopOnNavigate(pathname: string) {
  const fromHistory = useRef(false);
  useEffect(() => {
    const onPop = () => {
      fromHistory.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    if (fromHistory.current) {
      fromHistory.current = false;
      return;
    }
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);
}

/**
 * `announce` được TRUYỀN VÀO chứ không import.
 *
 * AnnounceBar là server component `async` (nó gọi getTranslations của
 * next-intl/server). Import nó vào file này — một client component — là kéo nó
 * qua ranh giới client, và React ném ngay "async/await is not yet supported in
 * Client Components". Không phải chỉ hỏng cái thanh đó: nó nằm ở layout gốc
 * nên MỌI trang không-phải-auth đều trắng. Trang /login vẫn chạy vì nhánh auth
 * không đụng tới nó — đúng cái làm lỗi này khó đoán khi chỉ nhìn code.
 *
 * Truyền vào dưới dạng prop thì phần tử được dựng ở phía server rồi mới giao
 * xuống, client chỉ quyết định có đặt nó vào cây hay không. Đổi lại, server vẫn
 * dựng nó cả trên trang auth dù không hiện — một thanh chữ, đổi lấy việc không
 * phải nhân đôi layout gốc.
 */
export function SiteChrome({
  children,
  announce,
  publicSettings,
}: {
  children: ReactNode;
  announce: ReactNode;
  publicSettings?: Record<string, string>;
}) {
  const pathname = usePathname();
  const isAuth = ROUTE_AUTH.includes(pathname);
  useScrollTopOnNavigate(pathname);

  if (ROUTE_BARE.includes(pathname)) {
    return (
      <main id="main" className="min-h-screen">
        {children}
      </main>
    );
  }

  if (isAuth) {
    // Không AnnounceBar, không Footer: cả hai đều mời người dùng đi chỗ khác,
    // mà trang này có đúng một việc cần xong.
    return (
      <div className="flex min-h-screen flex-col">
        <AuthHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {announce}
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer publicSettings={publicSettings} />
    </div>
  );
}
