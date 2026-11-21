import React from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export function RevenueArtwork() {
  return <Svg width="100%" height="100%" viewBox="0 0 420 210" accessible={Platform.OS === 'web' ? undefined : false} aria-hidden={true}>
    <Defs>
      <LinearGradient id="shop-body" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFFDFC" /><Stop offset="1" stopColor="#FFDADB" /></LinearGradient>
      <LinearGradient id="awning" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFB8A7" /><Stop offset="1" stopColor="#FF706B" /></LinearGradient>
      <LinearGradient id="parcel" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFDA99" /><Stop offset="1" stopColor="#FFA865" /></LinearGradient>
    </Defs>
    <Path d="M0 180C80 56 170 111 244 0H420V210H0Z" fill="#FF6B66" opacity=".14" />
    <Path d="M120 210C200 126 260 153 420 49V210Z" fill="#FF9F87" opacity=".12" />
    <G transform="translate(334 48)" opacity=".65">
      <Path d="M0 75H61M7 65V49M23 65V34M39 65V22M55 65V7" stroke="#FFC7BB" strokeWidth="8" />
      <Path d="M3 35L21 23L34 28L56 3M43 3H56V16" fill="none" stroke="#FFE0CE" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </G>
    <Rect x="130" y="55" width="160" height="129" rx="13" fill="#B51024" opacity=".18" transform="rotate(-5 210 120)" />
    <G transform="rotate(-4 210 110)">
      <Rect x="135" y="54" width="155" height="124" rx="10" fill="url(#shop-body)" />
      <Rect x="149" y="108" width="45" height="48" rx="9" fill="#FF706C" />
      <Path d="M157 119H161L166 140H183L188 124H163M169 128V136M177 128V136M165 132H186" fill="none" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="169" cy="146" r="2" fill="#FFF" /><Circle cx="181" cy="146" r="2" fill="#FFF" />
      <Rect x="205" y="114" width="65" height="8" rx="4" fill="#FFB9B5" />
      <Rect x="205" y="131" width="51" height="7" rx="3" fill="#FFCECB" />
      <Rect x="205" y="147" width="37" height="7" rx="3" fill="#FFCECB" />
      <Path d="M143 39H282L301 65H125Z" fill="#FFF5EA" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map(index => <Path key={index} d={`M${143 + index * 17.4} 39H${160.4 + index * 17.4}L${147 + index * 22} 65V73Q${136 + index * 22} 87 ${125 + index * 22} 73V65Z`} fill={index % 2 ? '#FFF9F0' : 'url(#awning)'} />)}
      <Path d="M143 39H282" stroke="#FFD5BF" strokeWidth="5" strokeLinecap="round" />
    </G>
    <Rect x="59" y="150" width="47" height="40" rx="3" fill="url(#parcel)" /><Rect x="78" y="150" width="9" height="20" fill="#FFE6B5" />
    <Rect x="95" y="163" width="41" height="29" rx="3" fill="url(#parcel)" /><Rect x="111" y="163" width="8" height="15" fill="#FFE6B5" />
    <Rect x="76" y="122" width="28" height="28" rx="2" fill="#FFD49D" /><Rect x="87" y="122" width="6" height="13" fill="#FFF0CC" />
    <Circle cx="323" cy="159" r="3" fill="#FFB1A0" /><Circle cx="337" cy="159" r="3" fill="#FFB1A0" /><Circle cx="351" cy="159" r="3" fill="#FFB1A0" />
  </Svg>;
}
