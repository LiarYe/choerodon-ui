import React, { isValidElement, ReactNode, useLayoutEffect } from 'react';
import { createRoot, Root } from 'react-dom/client';
import isString from 'lodash/isString';
import isNumber from 'lodash/isNumber';
import toString from 'lodash/toString';

function AfterCommit({ children, onCommit }: { children: ReactNode; onCommit: () => void }) {
  useLayoutEffect(onCommit, [onCommit]);
  return <>{children}</>;
}

export default async function getReactNodeText(node: ReactNode): Promise<string> {
  if (!node) {
    return '';
  }
  if (isString(node) || isNumber(node)) {
    return String(node);
  }
  if (typeof window === 'undefined' || typeof document === 'undefined' || !isValidElement(node)) {
    return toString(node);
  }

  const container = document.createElement('div');
  document.body.appendChild(container);
  let root: Root | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      root = createRoot(container, { onUncaughtError: reject });
      root.render(<AfterCommit onCommit={resolve}>{node}</AfterCommit>);
    });
    return container.textContent || '';
  } finally {
    try {
      root?.unmount();
    } finally {
      container.remove();
    }
  }
}
