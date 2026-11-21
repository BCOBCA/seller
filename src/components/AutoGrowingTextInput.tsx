import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Platform, TextInput } from 'react-native';
import type { TextInputProps } from 'react-native';

export function AutoGrowingTextInput(props: TextInputProps) {
  const input = useRef<React.ElementRef<typeof TextInput>>(null);
  const lastWidth = useRef(0);
  const [nativeHeight, setNativeHeight] = useState<number>();
  const resize = useCallback(() => {
    if (Platform.OS !== 'web' || !input.current) return;
    const element = input.current as unknown as HTMLTextAreaElement;
    const style = getComputedStyle(element);
    const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    element.style.height = 'auto';
    element.style.height = `${Math.ceil(element.scrollHeight + borders)}px`;
  }, []);
  useLayoutEffect(() => { resize(); }, [props.value, resize]);
  return <TextInput {...props} ref={input} multiline scrollEnabled={false}
    style={[props.style, { overflow: 'hidden' }, Platform.OS !== 'web' && nativeHeight != null && { height: nativeHeight }]}
    onLayout={event => {
      const width = event.nativeEvent.layout.width;
      if (width !== lastWidth.current) { lastWidth.current = width; resize(); }
      props.onLayout?.(event);
    }}
    onContentSizeChange={event => {
      if (Platform.OS !== 'web') setNativeHeight(Math.ceil(event.nativeEvent.contentSize.height) + 2);
      props.onContentSizeChange?.(event);
    }} />;
}
