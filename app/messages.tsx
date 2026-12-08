import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { ChatWorkspace } from '../src/components/chat/ChatWorkspace';
import { useSeller } from '../src/features/store';
import { api } from '../src/services/api';
import type { ChatTransport } from '../src/features/chat';

const transport: ChatTransport = (method, path, body) => method === 'GET' ? api.get(path) : method === 'POST' ? api.post(path, body) : api.put(path, body);
export default function Messages() {
  const { user, shop } = useSeller();
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, padding: 8 }}>
    <ChatWorkspace key={`${user?.id}:${shop.id}`} request={transport} scopeStoreId={shop.id} onExit={() => router.canGoBack() ? router.back() : router.replace('/')} onShop={() => router.push('/store')} onContext={item => item.type === 'product' ? router.push({ pathname: '/product/[id]', params: { id: item.id } }) : item.type === 'order' ? router.push({ pathname: '/order/[id]', params: { id: item.id } }) : router.push('/vouchers')} />
  </KeyboardAvoidingView>;
}
