import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { api } from '../services/api';

export async function uploadReturnEvidence(kind:'image'|'video'):Promise<string|null>{
  const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:kind==='video'?['videos']:['images'],allowsMultipleSelection:false,quality:1,videoMaxDuration:120});
  if(result.canceled)return null;
  const asset=result.assets[0],name=asset.fileName??`proof.${kind==='video'?'mp4':'jpg'}`;
  const extension=name.split('.').pop()?.toLowerCase();
  const types:Record<string,string>={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'};
  const mime=asset.mimeType??types[extension??''];
  if(!Object.values(types).includes(mime))throw new Error('Chọn ảnh JPEG/PNG/WebP hoặc video MP4/WebM.');
  if((asset.fileSize??asset.file?.size??0)>(kind==='video'?25:5)*1024*1024)throw new Error('Ảnh tối đa 5 MB; video tối đa 25 MB.');
  const body=new FormData();
  if(Platform.OS==='web'&&asset.file)body.append('file',asset.file.slice(0,asset.file.size,mime),name);
  else body.append('file',{uri:asset.uri,name,type:mime} as unknown as Blob);
  const uploaded=await api.post('/after-sales/attachments',body) as {url:string};
  if(!uploaded?.url)throw new Error('Chưa nhận được bằng chứng đã tải.');
  return uploaded.url;
}
