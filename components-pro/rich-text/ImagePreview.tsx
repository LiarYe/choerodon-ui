import React, { MouseEventHandler, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import ImageLightbox from './ImageLightbox';

interface Preview {
  slides: { src: string }[];
  index: number;
}

export default function ImagePreview({ children }: {
  children: (onClick: MouseEventHandler<HTMLDivElement>) => ReactNode;
}): React.ReactElement {
  const [preview, setPreview] = useState<Preview | null>(null);
  const trigger = useRef<{ image: HTMLImageElement; container: HTMLDivElement } | null>(null);

  // Wait until the portal has removed inert and finished its own focus cleanup.
  useEffect(() => {
    if (preview || !trigger.current) return undefined;
    const { image, container } = trigger.current;
    trigger.current = null;
    if (!container.isConnected) return undefined;

    const editor = container.querySelector<HTMLElement>('.ql-editor');
    // Quill owns editable contents: focus its editing host without touching the image blot.
    if (editor && editor.isContentEditable) {
      editor.focus();
      return undefined;
    }
    const target = editor && !editor.hasAttribute('contenteditable') && editor.contains(image) ? image : container;
    if (target.hasAttribute('tabindex')) {
      target.focus();
      return undefined;
    }
    target.tabIndex = -1;
    const cleanup = () => {
      target.removeEventListener('blur', cleanup);
      if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');
    };
    target.addEventListener('blur', cleanup);
    target.focus();
    if (target.ownerDocument.activeElement !== target) cleanup();
    return cleanup;
  }, [preview]);

  const open: MouseEventHandler<HTMLDivElement> = event => {
    const { currentTarget, target } = event;
    if (!(target instanceof HTMLImageElement)) return;
    const editor = target.closest('.ql-editor');
    if (!editor || editor !== currentTarget.querySelector('.ql-editor')) return;
    const images = Array.from(editor.querySelectorAll<HTMLImageElement>('img[src]'));
    const index = images.indexOf(target);
    if (index !== -1) {
      event.stopPropagation();
      trigger.current = { image: target, container: currentTarget };
      setPreview({ slides: images.map(image => ({ src: image.src })), index });
    }
  };

  return (
    <>
      {children(open)}
      {preview && (
        <Suspense fallback={null}>
          <ImageLightbox {...preview} close={() => setPreview(null)} />
        </Suspense>
      )}
    </>
  );
}
