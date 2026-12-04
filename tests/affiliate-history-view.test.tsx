import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { AffiliateProductHistoryModal } from '../src/components/affiliate/AffiliateProductHistoryModal';
const state = vi.hoisted(() => ({ path: '',data: undefined as unknown,error: '',loading: false,reload: vi.fn() }));
vi.mock('react-native',() => ({ Modal: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,View: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,Text: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,ScrollView: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,Pressable: ({ children }: { children: React.ReactNode }) => <button>{children}</button>,ActivityIndicator: () => <span>Đang tải</span> }));
vi.mock('lucide-react-native',() => ({ X: () => null }));
vi.mock('../src/theme',() => ({ colors: {},ui: {} }));
vi.mock('../src/components/ui',() => ({ Button: ({ title }: { title: string }) => <button>{title}</button>,Field: ({ label }: { label: string }) => <label>{label}</label>,SearchField: () => <input />,Chips: () => null }));
vi.mock('../src/features/use-vouchers',() => ({ useVoucherResource: (path: string | null) => { state.path = path ?? ''; return state; } }));
beforeEach(() => { state.data = undefined; state.error = ''; state.loading = false; vi.clearAllMocks(); });
it('uses the selected product endpoint and distinguishes unknown legacy state from the actual rate', () => {
  state.data = { items: [{ id: 'h',createdAt: '2027-01-01T00:00:00Z',actorDisplayName: 'Nguyễn An',action: 'SELLER_AFFILIATE_CONFIGURATION',oldEnabled: null,newEnabled: true,oldShopCommissionRate: null,newShopCommissionRate: .08,oldRevision: null,newRevision: 2,reason: null,isBulk: false }],page: 1,pageSize: 10,totalItems: 1,totalPages: 1 };
  const html = renderToStaticMarkup(<AffiliateProductHistoryModal product={{ id: 'real-product',name: 'Sản phẩm thật' }} onClose={vi.fn()} />);
  expect(state.path).toContain('/seller/affiliate/products/real-product/history?');
  expect(html).toContain('Nguyễn An'); expect(html).toContain('Chưa lưu trạng thái trước đó'); expect(html).toContain('8%'); expect(html).not.toContain('Trước: Đã tắt · 0%');
});
it('shows loading, error retry and empty states', () => {
  const render = () => renderToStaticMarkup(<AffiliateProductHistoryModal product={{ id: 'p',name: 'Sản phẩm' }} onClose={vi.fn()} />);
  state.loading = true; expect(render()).toContain('Đang tải');
  state.loading = false; state.error = 'Không kết nối được'; expect(render()).toContain('Không kết nối được'); expect(render()).toContain('Thử lại');
  state.error = ''; state.data = { items: [],page: 1,pageSize: 10,totalItems: 0,totalPages: 0 }; expect(render()).toContain('Chưa có thay đổi');
});
