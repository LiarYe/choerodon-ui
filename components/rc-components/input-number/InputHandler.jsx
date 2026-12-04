import React, { useEffect, useRef } from 'react';
import Touchable from 'rmc-feedback';

const InputHandler = function InputHandler(props) {
  const {
    prefixCls,
    disabled,
    onTouchStart,
    onTouchEnd,
    onMouseDown,
    onMouseUp,
    onMouseLeave,
    ...otherProps
  } = props;
  const handlerRef = useRef(null);

  useEffect(() => {
    const node = handlerRef.current;
    if (!node || disabled || !onTouchStart) {
      return undefined;
    }
    // React 19 registers the root touch listeners as passive, so preventDefault()
    // called from the React handler is ignored and the browser keeps emitting the
    // compatibility mouse events after touchend. Those events are replayed by
    // `rmc-feedback` as a touch start, which would step the value a second time.
    // Preventing the default action with a native non-passive listener keeps a
    // single touch to a single step.
    const preventDefault = (e) => {
      e.preventDefault();
    };
    node.addEventListener('touchstart', preventDefault, { passive: false });
    return () => {
      node.removeEventListener('touchstart', preventDefault);
    };
  }, [disabled, onTouchStart]);

  return (
    <Touchable
      disabled={disabled}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      activeClassName={`${prefixCls}-handler-active`}
    >
      <span {...otherProps} ref={handlerRef} />
    </Touchable>
  );
};

InputHandler.displayName = 'RcInputHandler';
export default InputHandler;
