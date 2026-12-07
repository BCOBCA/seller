import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Field, Page } from '../components/ui';
import { useSeller } from '../features/store';
import { useShopFinance } from '../features/use-shop-finance';
import { readWallet } from '../features/wallet';
import { readFinanceSettings, readWithdrawals, withdrawalStatuses } from '../features/after-sales';
import { api } from '../services/api';
import { dateTime, money, ui } from '../theme';

export default function ShopWithdrawalsScreen(){
  const {shop}=useSeller(),[page,setPage]=useState(1);
  const wallet=useShopFinance(shop.id,'wallet?page=1&pageSize=1',readWallet),settings=useShopFinance(shop.id,'finance-settings',readFinanceSettings),history=useShopFinance(shop.id,`withdrawals?page=${page}&pageSize=10`,readWithdrawals);
  const [amount,setAmount]=useState(''),[bankName,setBankName]=useState(''),[number,setNumber]=useState(''),[holder,setHolder]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);const pending=useRef(false),key=useRef('');
  const resetKey=(change:(v:string)=>void)=>(v:string)=>{change(v);key.current='';setNotice('');};
  const submit=async()=>{
    if(pending.current)return;setError('');setNotice('');
    try{
      if(!settings.data||!wallet.data)throw new Error('Chờ tải cấu hình và số dư trước khi rút tiền.');
      if(!/^\d+(\.\d{1,2})?$/.test(amount)||!Number.isFinite(Number(amount)))throw new Error('Nhập số tiền bằng đồng, không dùng dấu phân cách hàng nghìn.');
      if(bankName.trim().length<2||holder.trim().length<2||!/^\d{6,34}$/.test(number.trim()))throw new Error('Kiểm tra tên ngân hàng, số tài khoản và chủ tài khoản.');
      if(Number(amount)<settings.data.minimumWithdrawal||Number(amount)>settings.data.maximumWithdrawal||Number(amount)>wallet.data.summary.availableBalance)throw new Error('Số tiền không phù hợp hạn mức hoặc vượt số dư khả dụng.');
      pending.current=true;setSaving(true);key.current||=`shop-withdraw-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await api.post(`/seller/stores/${encodeURIComponent(shop.id)}/withdrawals`,{amount:Number(amount),bankName:bankName.trim(),accountNumber:number.trim(),accountHolder:holder.trim(),expectedConfigurationRevision:settings.data.revision},key.current);
      setNotice('Đã gửi yêu cầu. Số tiền được tạm giữ chờ admin kiểm tra và chuyển khoản.');setAmount('');setNumber('');key.current='';wallet.retry();history.retry();
    }catch(e){setError(e instanceof Error?e.message:'Chưa gửi được yêu cầu rút tiền.');}finally{pending.current=false;setSaving(false);}
  };
  return <Page title="Rút tiền của shop" subtitle={shop.name} back compact maxWidth={1080}>
    <Card><Text style={ui.label}>Số dư khả dụng</Text><Text style={ui.title}>{wallet.data?money(wallet.data.summary.availableBalance):'Đang tải…'}</Text><Text style={ui.small}>Quyết toán nội bộ khác với chuyển khoản. Tiền của yêu cầu rút sẽ được giữ ngay; nếu bị từ chối hoặc chuyển thất bại, khoản giữ được trả lại một lần.</Text></Card>
    {(wallet.error||settings.error)&&<Card><Text accessibilityRole="alert" style={ui.error}>{wallet.error||settings.error}</Text><Button title="Tải lại số dư và hạn mức" compact secondary onPress={()=>{wallet.retry();settings.retry();}}/></Card>}
    {settings.data&&wallet.data&&<Card><Text style={ui.label}>Tạo yêu cầu rút tiền</Text><Text style={ui.small}>Hạn mức: {money(settings.data.minimumWithdrawal)} – {money(settings.data.maximumWithdrawal)}. Admin kiểm tra thông tin thụ hưởng trước khi duyệt.</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}><View style={{flex:1,flexBasis:260,minWidth:0,gap:10}}><Field compact label="Số tiền muốn rút" value={amount} keyboardType="decimal-pad" onChangeText={resetKey(setAmount)} editable={!saving}/><Field compact label="Tên ngân hàng" value={bankName} onChangeText={resetKey(setBankName)} editable={!saving}/></View><View style={{flex:1,flexBasis:260,minWidth:0,gap:10}}><Field compact label="Số tài khoản nhận tiền" value={number} keyboardType="number-pad" onChangeText={resetKey(setNumber)} editable={!saving}/><Field compact label="Tên chủ tài khoản" value={holder} onChangeText={resetKey(setHolder)} editable={!saving}/></View></View>{!!error&&<Text accessibilityRole="alert" style={ui.error}>{error}</Text>}{!!notice&&<Text accessibilityLiveRegion="polite" style={ui.small}>{notice}</Text>}<Button compact title={saving?'Đang gửi…':'Gửi yêu cầu rút tiền'} disabled={saving} onPress={()=>void submit()}/></Card>}
    <Card><Text style={ui.label}>Lịch sử yêu cầu</Text>{history.loading?<Text style={ui.small}>Đang tải lịch sử…</Text>:history.error?<><Text style={ui.error}>{history.error}</Text><Button compact secondary title="Thử lại" onPress={history.retry}/></>:history.data?.items.length?history.data.items.map(w=><View key={w.id} style={{paddingVertical:12,gap:7,borderBottomWidth:1,borderBottomColor:'#E8E8ED'}}><View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:8}}><Text style={ui.label}>{money(w.amount)}</Text><Text style={ui.small}>{withdrawalStatuses[w.status]}</Text></View><Text style={ui.small}>{w.bankName} · {w.maskedAccountNumber} · {dateTime(w.createdAt)}</Text>{w.actualCashAmount!=null&&<Text style={ui.body}>Thực nhận: {money(w.actualCashAmount)} · Chênh lệch làm tròn: {money(w.roundingDifference??0)}</Text>}{w.transferStatus==='UNKNOWN'&&<Text style={ui.small}>Đang đối chiếu kết quả ngân hàng; tiền yêu cầu rút vẫn được giữ.</Text>}{!!w.transferReference&&<Text selectable style={ui.small}>Mã chuyển tiền: {w.transferReference}</Text>}{!!w.reason&&<Text style={ui.body}>{w.reason}</Text>}</View>):<Text style={ui.small}>Chưa có yêu cầu rút tiền.</Text>}{history.data&&<View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:8}}><Button compact secondary title="Trang trước" disabled={page<=1} onPress={()=>setPage(p=>p-1)}/><Text style={ui.small}>Trang {history.data.page}</Text><Button compact secondary title="Trang sau" disabled={page*history.data.pageSize>=history.data.totalItems} onPress={()=>setPage(p=>p+1)}/></View>}</Card>
  </Page>;
}
