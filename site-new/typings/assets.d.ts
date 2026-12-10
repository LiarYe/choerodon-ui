declare module '*.svg' {
  const url: string;
  export default url;
}

declare module '*.md?c7n-demo' {
  import type { ComponentType } from 'react';

  const Demo: ComponentType;
  export const css: string;
  export default Demo;
}
