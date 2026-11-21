import React from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Check, Store } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, sectionHeading } from '../../theme';

const benefits = ['Quản lý thông tin gian hàng', 'Theo dõi đơn hàng, vận chuyển', 'Theo dõi doanh thu cửa hàng', 'Đồng hành cùng BCOBCA'];

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const wide = width >= 1000;
  return <View style={styles.page}>
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 1100 622" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="auth-red" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#F84B4E" /><Stop offset="1" stopColor="#C82C32" /></LinearGradient>
          <LinearGradient id="auth-blush" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFDEE2" stopOpacity={0.8} /><Stop offset="1" stopColor="#FFF4F6" stopOpacity={0.2} /></LinearGradient>
        </Defs>
        <Path d="M0 408 C100 463 190 568 380 622 L0 622 Z" fill="url(#auth-blush)" />
        <Path d="M0 510 C100 551 98 591 303 622 L0 622 Z" fill="#F97175" />
        <Path d="M0 550 C106 584 129 610 235 622 L0 622 Z" fill="url(#auth-red)" />
        <Path d="M910 0 C972 31 1036 14 1100 106 L1100 0 Z" fill="#FFC6CD" />
        <Path d="M910 0 C969 28 1027 17 1100 79 L1100 0 Z" fill="#FF9EA8" />
        <Path d="M910 0 C959 22 1001 20 1034 37 L979 0 Z" fill="#F45D65" />
      </Svg>
    </View>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, !wide && styles.mobileScroll]}>
        <View style={[styles.container, !wide && styles.mobileContainer]}>
          {wide && <View style={styles.promo}>
            <View style={styles.brand}><Store size={30} color={colors.primary} strokeWidth={2.4} /><Text style={styles.brandName}>BCOBCA Seller</Text></View>
            <Text {...sectionHeading} style={styles.headline}>Kênh bán hàng dành cho{ '\n' }đối tác & nhà cung cấp</Text>
            <Text style={styles.description}>Quản lý gian hàng, sản phẩm, đơn hàng và doanh thu một cách dễ dàng, nhanh chóng trên BCOBCA.</Text>
            <View style={styles.benefits}>{benefits.map(benefit => <View style={styles.benefit} key={benefit}>
              <View style={styles.check}><Check size={11} color={colors.surface} strokeWidth={3} /></View><Text style={styles.benefitText}>{benefit}</Text>
            </View>)}</View>
            <Image source={require('../../../assets/seller-login-art.png')} resizeMode="contain" accessibilityLabel="Gian hàng trực tuyến trên laptop cùng kiện hàng và túi mua sắm" style={styles.illustration} />
          </View>}
          <View style={[styles.card, !wide && styles.mobileCard]}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flex: 1, backgroundColor: '#FCFAFD' },
  scroll: { flexGrow: 1, paddingHorizontal: 40, paddingVertical: 32, justifyContent: 'center' },
  mobileScroll: { paddingHorizontal: 16, paddingVertical: 28 },
  container: { width: '100%', maxWidth: 920, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 48 },
  mobileContainer: { flexDirection: 'column', maxWidth: 484, gap: 0 },
  promo: { flex: 1, paddingLeft: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 22 },
  brandName: { fontSize: 21, lineHeight: 28, fontWeight: '700', color: '#111319', letterSpacing: -0.5 },
  headline: { fontSize: 27, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6, color: '#111319', marginBottom: 12 },
  description: { color: '#555A69', fontSize: 14, lineHeight: 22 },
  benefits: { gap: 10, marginTop: 22 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  benefitText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 18 },
  check: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.primaryAction, alignItems: 'center', justifyContent: 'center' },
  illustration: { width: '100%', height: 224, marginTop: 18 },
  card: { width: 484, paddingHorizontal: 34, paddingVertical: 24, backgroundColor: colors.surface, borderRadius: 20, boxShadow: '0px 14px 44px rgba(85, 39, 62, 0.10)' },
  mobileCard: { width: '100%', paddingHorizontal: 24, paddingVertical: 28, borderRadius: 18 },
});
