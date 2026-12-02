import { cloneElement, ReactElement, Ref, useImperativeHandle, useRef } from 'react';
import useMergedRef, { elementRef } from '../_util/useMergedRef';

type InputHandle = Pick<HTMLElement, 'focus' | 'blur'>;

export interface InputElementProps {
  children: ReactElement<any>;
  ref?: Ref<InputHandle>;
}

export default function InputElement({ children, ref, ...props }: InputElementProps) {
  const input = useRef<InputHandle>(null);
  const childRef = useMergedRef(input, elementRef<InputHandle>(children));
  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus?.(),
    blur: () => input.current?.blur?.(),
  }), []);
  return cloneElement(children, { ...props, ref: childRef }, null);
}
