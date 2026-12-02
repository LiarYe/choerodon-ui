import { ReactElement, Ref, useMemo } from 'react';

export function elementRef<T>(child: ReactElement<{ ref?: Ref<T> }>) {
  return child.props.ref;
}

function attach<T>(ref: NonNullable<Ref<T>>, node: T | null) {
  if (typeof ref === 'function') {
    const cleanup = ref(node);
    return typeof cleanup === 'function' ? cleanup : () => { ref(null); };
  }
  ref.current = node;
  return () => { ref.current = null; };
}

export function mergeRefs<T>(first: Ref<T>, second?: Ref<T>): Ref<T> {
  if (!first || !second) return first || second || null;
  return node => {
    const detachFirst = attach(first, node);
    const detachSecond = attach(second, node);
    return () => {
      detachFirst();
      detachSecond();
    };
  };
}

export default function useMergedRef<T>(first: Ref<T>, second?: Ref<T>): Ref<T> {
  return useMemo(() => mergeRefs(first, second), [first, second]);
}
