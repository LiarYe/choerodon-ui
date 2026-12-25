import React, { lazy } from 'react';

if (typeof document !== 'undefined') {
  // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
  require('yet-another-react-lightbox/styles.css');
}

interface ImageLightboxProps {
  slides: { src: string }[];
  index: number;
  close: () => void;
}

const toolbar = { buttons: [<span key="title">images</span>, 'close'] };

export default lazy(async () => {
  const [{ default: Lightbox }, { default: Zoom }] = await Promise.all([
    import('yet-another-react-lightbox'),
    import('yet-another-react-lightbox/plugins/zoom'),
  ]);
  const plugins = [Zoom];
  function ImageLightbox(props: ImageLightboxProps): React.ReactElement {
    return (
      <Lightbox
        {...props}
        open
        carousel={{ finite: true }}
        controller={{ closeOnBackdropClick: true }}
        plugins={plugins}
        toolbar={toolbar}
      />
    );
  }
  return { default: ImageLightbox };
});
