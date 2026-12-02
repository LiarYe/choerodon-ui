import { version } from 'react';
import { ForwardRef, Memo } from 'react-is';

const refAsProp = parseInt(version, 10) >= 19;

// Eligibility only: a component may ignore ref or expose a non-DOM handle.
export default function acceptsHostRef(type: unknown, allowExplicitHost = false): boolean {
  if (typeof type === 'string') return true;
  if (typeof type === 'function') {
    return type.prototype?.isReactComponent
      ? allowExplicitHost && typeof type.prototype.getHostNode === 'function'
      : refAsProp;
  }
  if (!type || typeof type !== 'object') return false;
  const wrapper = type as { $$typeof?: symbol; type?: unknown };
  return wrapper.$$typeof === Memo ? acceptsHostRef(wrapper.type, allowExplicitHost) : wrapper.$$typeof === ForwardRef;
}
