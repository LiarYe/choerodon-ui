import React, {
  forwardRef,
  ForwardRefExoticComponent,
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import { TooltipManager } from 'choerodon-ui/shared';
import { TooltipContainerRef, TooltipManagerType } from 'choerodon-ui/shared/tooltip-manager';
import ConfigContext from 'choerodon-ui/lib/config-provider/ConfigContext';
import { getProPrefixCls } from 'choerodon-ui/lib/configure/utils';
import { getGlobalPopupContainer } from 'choerodon-ui/lib/trigger/Popup';
import Tooltip, { TooltipProps } from './Tooltip';
import TaskRunner from '../_util/TaskRunner';
import isMobile from '../_util/isMobile';
import { canUseDom } from '../_util/styleChecker';

export const suffixCls = 'singleton-tooltip';

export { TooltipContainerRef, TooltipManagerType };

const TooltipContainer: ForwardRefExoticComponent<any> = forwardRef<TooltipContainerRef>((_, ref) => {
  const task = useMemo(() => new TaskRunner(), []);
  const [tooltipProps, setTooltipProps] = useState<TooltipProps>();
  const { getTooltipTheme, getTooltipPlacement } = useContext(ConfigContext);
  const open = useCallback((target, args, duration = 100) => {
    task.cancel();
    task.delay(duration, () => {
      setTooltipProps({
        theme: getTooltipTheme(),
        placement: getTooltipPlacement(),
        ...args,
        hidden: false,
        getRootDomNode: () => target,
      });
    });
    return task;
  }, [task, getTooltipTheme, getTooltipPlacement]);
  const close = useCallback((duration = 100) => {
    task.cancel();
    task.delay(duration, () => {
      setTooltipProps((preState) => ({
        ...preState,
        hidden: true,
      }));
    });
    return task;
  }, [task]);
  const enterTimer = useRef<number | undefined>(undefined);
  useLayoutEffect(() => () => {
    window.clearTimeout(enterTimer.current);
    task.cancel();
  }, [task]);
  const handlePopupMouseEnter = useCallback(() => {
    window.clearTimeout(enterTimer.current);
    enterTimer.current = window.setTimeout(() => {
      if (!isMobile()) task.cancel();
    }, 1);
  }, [task]);
  const handlePopupMouseLeave = useCallback(() => {
    window.clearTimeout(enterTimer.current);
    if (!isMobile()) {
      close();
    }
  }, [close]);
  useImperativeHandle(ref, () => ({
    open,
    close,
  }), [open, close]);

  return (
    <Tooltip {...tooltipProps} onPopupMouseEnter={handlePopupMouseEnter} onPopupMouseLeave={handlePopupMouseLeave} />
  );
});

function getRoot() {
  let { root } = TooltipManager;
  if (typeof window !== 'undefined') {
    const popupContainer = getGlobalPopupContainer();
    const doc = window.document;
    if (root) {
      if (!root.parentNode) {
        popupContainer.appendChild(root);
      }
    } else {
      root = doc.createElement('div');
      root.className = `${getProPrefixCls(suffixCls)}-container`;
      popupContainer.appendChild(root);
      TooltipManager.root = root;
    }
  }
  return root;
}

let pending: Promise<TooltipContainerRef> | undefined;

function getContainer(): Promise<TooltipContainerRef | undefined> {
  if (!canUseDom()) return Promise.resolve(undefined);
  const { container } = TooltipManager;
  if (container?.current) return Promise.resolve(container.current);
  if (!pending) {
    const root = createRoot(getRoot()!);
    pending = new Promise(resolve => {
      root.render(<TooltipContainer ref={(current: TooltipContainerRef | null) => {
        TooltipManager.container = current ? { current } : undefined;
        if (current) {
          pending = undefined;
          resolve(current);
        }
      }} />);
    });
  }
  return pending;
}

export async function show(target: HTMLElement, props: TooltipProps, duration = 100): Promise<TaskRunner | undefined> {
  const container = await getContainer();
  return container?.open(target, props, duration);
}

export async function hide(duration = 100): Promise<TaskRunner | undefined> {
  const container = await getContainer();
  return container?.close(duration);
}
