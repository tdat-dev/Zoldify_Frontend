"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Mail, Phone, MapPin, Globe, Home, Search, Plus, MessageSquare, User } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { settingService } from '@/services/setting.service';

interface PublicContact {
  contact_email?: string;
  contact_phone?: string;
  contact_address?: string;
  contact_facebook?: string;
  contact_zalo?: string;
}

// `latest` trỏ tới bản phát hành mới nhất, nên ra bản app mới không phải sửa web.
// Mỗi bản phát hành phải có file tên đúng `Zoldify.apk`, không link này hỏng.
const LINK_APP_ANDROID =
  'https://github.com/tdat-dev/Zoldify_Mobile/releases/latest/download/Zoldify.apk';

export default function Footer() {
  const t = useTranslations('footer');
  const pathname = usePathname();
  const [contact, setContact] = useState<PublicContact>({});

  useEffect(() => {
    let active = true;
    settingService
      .getPublic()
      .then((res) => {
        if (!active) return;
        const data = res?.data?.data ?? res?.data;
        if (data && typeof data === 'object') setContact(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const contactEmail = contact.contact_email?.trim() || 'admin@zoldify.com';
  const contactPhone = contact.contact_phone?.trim();
  const contactAddress = contact.contact_address?.trim();
  const contactFacebook = contact.contact_facebook?.trim();
  const contactZalo = contact.contact_zalo?.trim();

  return (
    <>
      {/* Footer - hiện trên cả mobile; pb-20 để không bị bottom nav che */}
      <footer className="bg-surface-card border-t border-ink/10 py-[30px] pb-24 md:pb-[30px]">
        <div className="container mx-auto px-4 max-w-[1200px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-16 py-4 md:py-[30px]">
            {/* Service */}
            <div>
              <h3 className="font-bold text-small text-ink mb-4 uppercase tracking-wide">{t('buyAndSell')}</h3>
              <ul className="space-y-3 text-small text-ink">
                <li><Link href="/search" className="inline-block py-1 hover:text-brand transition-colors">{t('findItems')}</Link></li>
                <li><Link href="/product/create" className="inline-block py-1 hover:text-brand transition-colors">{t('sell')}</Link></li>
                <li><Link href="/profile/orders" className="inline-block py-1 hover:text-brand transition-colors">{t('myOrders')}</Link></li>
                <li><Link href="/shop/orders" className="inline-block py-1 hover:text-brand transition-colors">{t('mySales')}</Link></li>
                <li><Link href="/profile/wallet" className="inline-block py-1 hover:text-brand transition-colors">{t('wallet')}</Link></li>
                <li><a href={LINK_APP_ANDROID} className="inline-block py-1 hover:text-brand transition-colors">{t('androidApp')}</a></li>
              </ul>
            </div>

            {/* Pay */}
            <div>
              <h3 className="font-bold text-small text-ink mb-4 uppercase tracking-wide">{t('payment')}</h3>
              {/* Liệt kê bằng chữ đúng những gì trang checkout thật sự hỗ trợ.
                  Trước đây là logo Visa/Mastercard/JCB hotlink từ Wikimedia. */}
              <ul className="space-y-3 text-small text-ink">
                <li>{t('cod')}</li>
                <li>{t('wallet')}</li>
                <li>{t('payos')}</li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-bold text-small text-ink mb-4 uppercase tracking-wide">{t('contact')}</h3>
              <ul className="space-y-3 text-small text-ink">
                <li className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                  <a href={`mailto:${contactEmail}`} className="inline-block py-1 hover:text-brand transition-colors">{contactEmail}</a>
                </li>
                {contactPhone && (
                  <li className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                    <a href={`tel:${contactPhone.replace(/\s+/g, '')}`} className="inline-block py-1 hover:text-brand transition-colors">{contactPhone}</a>
                  </li>
                )}
                {contactAddress && (
                  <li className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-ink shrink-0 mt-1" aria-hidden="true" />
                    <span className="inline-block py-0.5">{contactAddress}</span>
                  </li>
                )}
                {contactFacebook && (
                  <li className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                    <a href={contactFacebook} target="_blank" rel="noopener noreferrer" className="inline-block py-1 hover:text-brand transition-colors truncate">
                      Facebook
                    </a>
                  </li>
                )}
                {contactZalo && (
                  <li className="flex items-center gap-3">
                    <MessageSquare className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                    {contactZalo.startsWith('http') ? (
                      <a href={contactZalo} target="_blank" rel="noopener noreferrer" className="inline-block py-1 hover:text-brand transition-colors">
                        Zalo
                      </a>
                    ) : (
                      <span className="inline-block py-1">Zalo: {contactZalo}</span>
                    )}
                  </li>
                )}
                <li className="flex items-center gap-3">
                  <MessageSquare className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                  <Link href="/chat" className="inline-block py-1 hover:text-brand transition-colors">{t('chatSeller')}</Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-ink/10 mt-6 pt-6">
          <div className="text-center text-small text-ink">
            <p>{t('rights', { year: new Date().getFullYear() })}</p>
            <p className="mt-1">{t('region')}</p>
            <p className="mt-1">{t('email', { email: contactEmail })}</p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation - Like Shopee/Lazada */}
      <nav aria-label={t('navMain')} className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-ink/10 md:hidden z-sticky pb-safe">
        <div className="flex h-16">
          {/* Trang chủ */}
          <Link href="/" aria-current={pathname === '/' ? 'page' : undefined} className={`w-1/5 flex flex-col items-center justify-center gap-0.5 ${pathname === '/' || pathname === '/home' ? 'text-brand' : 'text-ink-muted'}`}>
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="text-caption font-medium">{t('navHome')}</span>
          </Link>

          {/* Tìm kiếm */}
          <Link href="/search" aria-current={pathname.startsWith('/search') ? 'page' : undefined} className={`w-1/5 flex flex-col items-center justify-center gap-0.5 ${pathname.startsWith('/search') ? 'text-brand' : 'text-ink-muted'}`}>
            <Search className="w-5 h-5" aria-hidden="true" />
            <span className="text-caption font-medium">{t('navSearch')}</span>
          </Link>

          {/* Đăng bán - Nút nổi bật */}
          <Link href="/product/create" className="w-1/5 flex flex-col items-center justify-center gap-0.5 -mt-2 text-brand">
            <div className="w-10 h-10 bg-gradient-to-r from-brand to-brand-accent rounded-full flex items-center justify-center border-2 border-white">
              <Plus className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className="text-caption font-bold">{t('navSell')}</span>
          </Link>

          {/* Chat */}
          <Link href="/chat" aria-current={pathname.startsWith('/chat') ? 'page' : undefined} className={`w-1/5 flex flex-col items-center justify-center gap-0.5 ${pathname.startsWith('/chat') ? 'text-brand' : 'text-ink-muted'}`}>
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
            <span className="text-caption font-medium">{t('navChat')}</span>
          </Link>

          {/* Tài khoản */}
          <Link href="/profile" aria-current={pathname.startsWith('/profile') ? 'page' : undefined} className={`w-1/5 flex flex-col items-center justify-center gap-0.5 ${pathname.startsWith('/profile') ? 'text-brand' : 'text-ink-muted'}`}>
            <User className="w-5 h-5" aria-hidden="true" />
            <span className="text-caption font-medium">{t('navAccount')}</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
