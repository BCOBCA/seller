import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { WebAppInstallButton } from '../src/components/WebAppInstallButton.web';
import { WebAppInstallController } from '../src/features/web-app-install';

const state=vi.hoisted(()=>({ controller:null as WebAppInstallController|null,actions:{} as Record<string,()=>void> }));
vi.mock('../src/features/web-app-install-runtime',()=>({
  webAppInstall:{ subscribe:(listener:()=>void)=>state.controller!.subscribe(listener),getSnapshot:()=>state.controller!.getSnapshot(),install:()=>state.controller!.install() },
  currentInstallationHelp:()=>({title:'Cài web app trên iPhone / iPad',steps:['Mở bằng Safari','Thêm vào màn hình chính']}),
}));
vi.mock('react-native',()=>({
  View:({children}:{children?:React.ReactNode})=><div>{children}</div>,Text:({children}:{children?:React.ReactNode})=><span>{children}</span>,
  ScrollView:({children}:{children?:React.ReactNode})=><div>{children}</div>,
  Modal:({visible,children}:{visible:boolean;children?:React.ReactNode})=>visible?<div role="dialog">{children}</div>:null,
  StyleSheet:{create:(styles:unknown)=>styles},
  Pressable:({children,onPress,accessibilityLabel,disabled}:{children?:React.ReactNode;onPress:()=>void;accessibilityLabel?:string;disabled?:boolean})=>{
    if(accessibilityLabel)state.actions[accessibilityLabel]=onPress;
    return <button disabled={disabled} aria-label={accessibilityLabel}>{children}</button>;
  },
}));
vi.mock('lucide-react-native',()=>Object.fromEntries(['CheckCircle2','ChevronRight','Download','Smartphone','X'].map(name=>[name,()=>null])));
beforeEach(()=>{state.controller=new WebAppInstallController();state.actions={};});
it.each(['row','card','menu'] as const)('keeps the %s install action discoverable even before the browser emits a prompt',variant=>{
  const html=renderToStaticMarkup(<WebAppInstallButton variant={variant}/>);expect(html).toContain('Tải web app');expect(html).not.toContain('disabled=""');
});
it('does not invoke browser installation for already installed or disabled actions',()=>{
  state.controller!.markInstalled();const install=vi.spyOn(state.controller!,'install');
  const html=renderToStaticMarkup(<WebAppInstallButton/>);expect(html).toContain('Đã cài web app');expect(html).toContain('disabled=""');
  state.actions['Đã cài web app']();expect(install).not.toHaveBeenCalled();
});
it('calls the deferred browser prompt directly from the user action',()=>{
  const prompt=vi.fn(async()=>{});state.controller!.capture({preventDefault:()=>{},prompt,userChoice:Promise.resolve({outcome:'dismissed'})});
  renderToStaticMarkup(<WebAppInstallButton/>);state.actions['Tải web app']();expect(prompt).toHaveBeenCalledOnce();
});
