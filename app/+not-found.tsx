import React from 'react';
import { useRouter } from 'expo-router';
import { Button, EmptyState, Page } from '../src/components/ui';

export default function NotFound() {
  const router = useRouter();
  return <Page title="Không tìm thấy trang"><EmptyState title="Đường dẫn không tồn tại" message="Trở về tổng quan để tiếp tục quản lý cửa hàng."><Button title="Về tổng quan" onPress={() => router.replace('/')} /></EmptyState></Page>;
}
