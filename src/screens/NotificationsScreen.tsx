import React, { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { api } from '../services/api';
import { readAllPages } from '../services/client';
import { mapPage } from '../services/mappers';
import { useSeller } from '../features/store';
import { notificationsChanged, onNotificationsChanged } from '../features/notification-events';
import { mapSellerNotification, markSellerNotificationsRead, sellerNotificationTarget, type SellerNotification, type SellerNotificationCategory, type SellerNotificationSort, type SellerNotificationStatus } from '../features/notifications';
import { SellerNotificationsView } from '../components/notifications/SellerNotificationsView';

export default function NotificationsPage() {
  const accountId = useSeller().user?.id;
  return <Inbox key={accountId ?? 'guest'} accountId={accountId} />;
}

function Inbox({ accountId }: { accountId?: string }) {
  const [items, setItems] = useState<SellerNotification[]>();
  const [loading, setLoading] = useState(!!accountId), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [actionError, setActionError] = useState('');
  const [category, setCategory] = useState<SellerNotificationCategory>('all');
  const [status, setStatus] = useState<SellerNotificationStatus>('all');
  const [sort, setSort] = useState<SellerNotificationSort>('newest');
  const [page, setPage] = useState(1);
  const active = useRef(true), writing = useRef(false), generation = useRef(0);
  const load = useCallback(async () => {
    if (!accountId) return;
    const run = ++generation.current;
    try {
      const result = await readAllPages(page => {
        if (!active.current || run !== generation.current) throw new Error('Phiên thông báo đã thay đổi.');
        return api.get(`/notifications?page=${page}&pageSize=100`).then(value => mapPage(value, mapSellerNotification));
      });
      if (active.current && run === generation.current) { setItems(Array.from(new Map(result.map(item => [item.id, item])).values())); setError(''); }
    } catch (reason) {
      if (active.current && run === generation.current) setError(reason instanceof Error ? reason.message : 'Không tải được thông báo.');
    } finally { if (active.current && run === generation.current) setLoading(false); }
  }, [accountId]);
  useEffect(() => {
    active.current = true;
    void load();
    const unsubscribe = onNotificationsChanged(() => { if (!writing.current) { setLoading(true); setError(''); void load(); } });
    return () => { active.current = false; unsubscribe(); };
  }, [load]);

  const read = async (item?: SellerNotification) => {
    if (!accountId || writing.current || loading) return;
    writing.current = true; setBusy(true); setActionError('');
    let succeeded = false;
    try {
      await markSellerNotificationsRead(item ? [item] : items ?? [], id => {
        if (!active.current) return Promise.reject(new Error('Phiên thông báo đã thay đổi.'));
        return api.put(`/notifications/${encodeURIComponent(id)}/read`, {});
      });
      succeeded = true;
    } catch (reason) {
      if (active.current) setActionError(reason instanceof Error ? reason.message : 'Không thể cập nhật thông báo.');
    } finally {
      if (active.current) { await load(); if (active.current) { notificationsChanged(); setBusy(false); } }
      writing.current = false;
    }
    if (succeeded && item && active.current) { const target = sellerNotificationTarget(item); if (target) router.push(target); }
  };

  return <SellerNotificationsView items={items} loading={loading} busy={busy} error={error || actionError}
    category={category} status={status} sort={sort} page={page}
    onCategory={value => { setCategory(value); setPage(1); }} onStatus={value => { setStatus(value); setPage(1); }} onSort={value => { setSort(value); setPage(1); }} onPage={setPage}
    onOpen={item => { void read(item); }} onReadAll={() => { void read(); }} onRetry={() => { setActionError(''); setError(''); setLoading(true); void load(); }} />;
}
