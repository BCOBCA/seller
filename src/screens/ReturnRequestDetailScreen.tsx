import { useRef, useState } from 'react';
import { Image, Linking, Modal, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Button, Card, Field, Page } from '../components/ui';
import { useSeller } from '../features/store';
import { queryValue } from '../features/model';
import { useShopFinance } from '../features/use-shop-finance';
import { readReturnCase, returnStages } from '../features/after-sales';
import { uploadReturnEvidence } from '../features/return-evidence';
import { api } from '../services/api';
import { colors, dateTime, money, ui } from '../theme';

export default function ReturnRequestDetailScreen(){
  const {id}=useLocalSearchParams<{id?:string|string[]}>(),{shop}=useSeller(),caseId=queryValue(id);
  const state=useShopFinance(shop.id,`returns/${encodeURIComponent(caseId)}`,readReturnCase),data=state.data;
  const [reason,setReason]=useState(''),[proof,setProof]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false),[image,setImage]=useState<string|null>(null);const pending=useRef(false);
  const save=async(kind:'decision'|'inspection'|'message'|'confirm'|'shipment'|'complaint',decision='')=>{
    if(pending.current)return;setError('');setNotice('');
    try{
      if(kind!=='shipment'&&reason.trim().length<5)throw new Error('Nhập lý do hoặc kết quả kiểm tra ít nhất 5 ký tự.');
      const evidence=proof.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);if(evidence.length>8||evidence.some(v=>!/^https?:\/\//.test(v)))throw new Error('Tối đa 8 liên kết ảnh/video hợp lệ, mỗi liên kết một dòng.');
      pending.current=true;setSaving(true);const path=`/seller/stores/${encodeURIComponent(shop.id)}/returns/${encodeURIComponent(caseId)}`;
      if(kind==='complaint')await api.post(path+'/complaints',{refundId:caseId,subject:reason.trim(),evidence});
      else if(kind==='confirm'||kind==='shipment')await api.post(path+'/'+kind,{decision,reason:reason.trim()});
      else if(kind==='message')await api.post(path+'/messages',{reason:reason.trim(),evidence});
      else await api.put(path+'/'+kind,{decision,reason:reason.trim(),evidence});
      setNotice('Đã lưu phản hồi và cập nhật tiến trình yêu cầu.');setReason('');setProof('');state.retry();
    }catch(e){setError(e instanceof Error?e.message:'Chưa lưu được phản hồi.');}finally{pending.current=false;setSaving(false);}
  };
  const upload=async(kind:'image'|'video')=>{if(pending.current)return;pending.current=true;setSaving(true);setError('');try{const url=await uploadReturnEvidence(kind);if(url)setProof(v=>[v,url].filter(Boolean).join('\n'));}catch(e){setError(e instanceof Error?e.message:'Không tải được bằng chứng.');}finally{pending.current=false;setSaving(false);}};
  return <Page title="Chi tiết yêu cầu trả hàng" subtitle={data?`Đơn ${data.orderCode}`:shop.name} back compact maxWidth={1080}>
    {state.loading?<Card><Text style={ui.small}>Đang tải yêu cầu…</Text></Card>:state.error?<Card><Text style={ui.error}>{state.error}</Text><Button compact title="Thử lại" secondary onPress={state.retry}/></Card>:data&&<>
      <Card><View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:8}}><Text style={ui.label}>{returnStages[data.returnStage]??data.returnStage}</Text><Text style={ui.title}>{money(data.amount)}</Text></View><Text style={ui.body}>{data.reason}</Text>{data.shipments?.map(shipment=><Text key={shipment.id} selectable style={ui.small}>Vận đơn lần {shipment.attemptNumber}: {shipment.trackingCode||'Chờ cấp mã'} · {returnStages[shipment.status]??shipment.status}{shipment.failureReason?` · ${shipment.failureReason}`:''}</Text>)}<Text style={ui.small}>Khách gửi: {dateTime(data.createdAt)}</Text>{data.responseDueAt&&<Text style={ui.small}>Hạn xử lý bước hiện tại: {dateTime(data.responseDueAt)}. Quá hạn sẽ chuyển admin xử lý.</Text>}{!!data.shopResponse&&<Text style={ui.body}>Phản hồi trước: {data.shopResponse}</Text>}{data.items.map(item=><View key={item.orderItemId} style={{gap:4}}><Text style={ui.label}>{item.productName}</Text><Text style={ui.small}>{item.sku} · Số lượng trả: {item.quantity} · {money(item.amount)}</Text></View>)}<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{data.evidence.map((url,i)=><Pressable key={url} accessibilityRole="button" accessibilityLabel={`Xem minh chứng ${i+1}`} onPress={()=>{if(/\/video\/upload\/|\.(mp4|webm)(\?|$)/i.test(url))void Linking.openURL(url);else setImage(url);}}>{/\/video\/upload\/|\.(mp4|webm)(\?|$)/i.test(url)?<Text style={ui.body}>▶ Xem video</Text>:<Image source={{uri:url}} style={{width:90,height:90,borderRadius:7,backgroundColor:colors.background}} resizeMode="contain"/>}</Pressable>)}</View></Card>
      {!!data.returnTrackingCode&&<Card><Text style={ui.label}>Vận chuyển trả hàng</Text><Text selectable style={ui.body}>{data.returnCarrier} · {data.returnTrackingCode}</Text>{data.returnReceivedAt&&<Text style={ui.small}>Nhận lại lúc {dateTime(data.returnReceivedAt)}</Text>}<Text style={ui.small}>Nhận lại hàng và hoàn tiền là hai bước riêng. Chỉ ghi nhận nhận lại khi đã nhận sản phẩm thực tế.</Text></Card>}
      {!['COMPLETED','REJECTED'].includes(data.status)&&<Card><Text style={ui.label}>Phản hồi và cung cấp minh chứng</Text><Field compact label="Lý do / kết quả kiểm tra" value={reason} onChangeText={setReason} multiline editable={!saving} maxLength={2000}/><View style={{flexDirection:'row',gap:8}}><Button compact secondary title="Thêm ảnh" disabled={saving} onPress={()=>void upload('image')}/><Button compact secondary title="Thêm video" disabled={saving} onPress={()=>void upload('video')}/></View>{!!proof&&<Text style={ui.small}>Đã tải {proof.split('\n').length} bằng chứng</Text>}
        {data.status==='PENDING'&&data.returnStage==='WAITING_SHOP_CONFIRM'&&<Button compact title="Xác nhận hoàn theo quyết định admin" disabled={saving} onPress={()=>void save('confirm')}/>}
        {data.status==='PENDING'&&data.returnStage==='WAITING_RETURN'&&<Button compact title="Tạo vận đơn hoàn hàng" disabled={saving} onPress={()=>void save('shipment')}/>}
        {data.status==='PENDING'&&data.returnStage==='ESCALATED'&&<Button compact secondary title="Gửi khiếu nại tới admin" disabled={saving} onPress={()=>void save('complaint')}/>}
        {data.status==='PENDING'&&data.returnStage==='WAITING_SHOP'&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><Button compact title="Chấp nhận yêu cầu" disabled={saving} onPress={()=>void save('decision','ACCEPT')}/><Button compact secondary title="Không đồng ý, chuyển admin" disabled={saving} onPress={()=>void save('decision','REJECT')}/></View>}
        {data.status==='PENDING'&&['IN_TRANSIT','RECEIVED','INSPECTING'].includes(data.returnStage)&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{!data.returnReceivedAt?<Button compact title="Chờ GHN xác minh giao hàng hoàn" disabled onPress={()=>void save('inspection','RECEIVED')}/>:<Button compact title="Đồng ý hoàn tiền sau kiểm tra" disabled={saving} onPress={()=>void save('inspection','ACCEPT')}/>}<Button compact secondary title="Có tranh chấp về hàng trả" disabled={saving} onPress={()=>void save('inspection','DISPUTE')}/></View>}
        <Button compact secondary title="Gửi bổ sung nội dung / minh chứng" disabled={saving} onPress={()=>void save('message')}/>
      </Card>}
      {!!error&&<Text accessibilityRole="alert" style={ui.error}>{error}</Text>}{!!notice&&<Text accessibilityLiveRegion="polite" style={ui.small}>{notice}</Text>}
      <Card><Text style={ui.label}>Lịch sử xử lý</Text>{data.history.map(event=><View key={event.id} style={{gap:4,paddingVertical:8,borderBottomWidth:1,borderBottomColor:colors.border}}><Text style={ui.small}>{dateTime(event.createdAt)}</Text><Text style={ui.body}>{event.reason}</Text>{event.evidence?.map((url,i)=><Button key={url} compact secondary title={`Xem bằng chứng ${i+1}`} onPress={()=>void Linking.openURL(url)}/>)}</View>)}</Card>
    </>}
    <Modal visible={!!image} transparent onRequestClose={()=>setImage(null)}><View style={{flex:1,backgroundColor:'#000E',padding:16,gap:15}}><Button compact secondary title="Đóng minh chứng" onPress={()=>setImage(null)}/>{image&&<Image source={{uri:image}} style={{flex:1,width:'100%'}} resizeMode="contain"/>}</View></Modal>
  </Page>;
}
