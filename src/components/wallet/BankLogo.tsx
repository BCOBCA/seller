import { useState } from 'react';
import { Image, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { findBank } from '../../services/bank-directory';
import { colors } from '../../theme';

export function BankLogo({ name }: { name: string }) {
  const bank = findBank(name);
  return <BankLogoImage key={bank?.code ?? name} logo={bank?.logo} />;
}
function BankLogoImage({ logo }: { logo?: string }) {
  const [failed, setFailed] = useState(false);
  return <View style={{ width: 40, height: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', borderWidth: 1, borderColor: colors.border, borderRadius: 6 }}>
    {logo && !failed ? <Image source={{ uri: logo }} resizeMode="contain" onError={() => setFailed(true)} style={{ width: 34, height: 26 }} /> : <Building2 size={20} color={colors.muted} />}
  </View>;
}
