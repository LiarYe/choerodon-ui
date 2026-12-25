import React, { Component } from 'react';
import omit from 'lodash/omit';
import { toJS } from 'mobx';
import classNames from 'classnames';
import { delta2Html } from './utils';
import ImagePreview from './ImagePreview';

// The viewer is also used by BaseEditor. Browser bundles include its shared stylesheet.
if (typeof document !== 'undefined') {
  // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
  require('react-quill-new/dist/quill.snow.css');
}

export interface RichTextViewerProps {
  deltaOps?: any;
  className?: string;
  style?: React.CSSProperties;
}

// Internal presentation shared by the Delta viewer and the editor's HTML preview.
export function PreviewContent({ content, className, ...rest }: React.HTMLAttributes<HTMLDivElement> & { content: string }) {
  return (
    <div {...rest} className={classNames(className, 'quill')}>
      <ImagePreview>
        {onClick => (
          <div className="ql-container ql-snow" onClick={onClick}>
            <div dangerouslySetInnerHTML={{ __html: content }} className="ql-editor" />
          </div>
        )}
      </ImagePreview>
    </div>
  );
}

class RichTextViewer extends Component<RichTextViewerProps> {
  escape = str => str.replace(/<\/script/g, '<\\/script').replace(/<!--/g, '<\\!--');

  getOtherProps() {
    return omit(this.props, ['deltaOps']);
  }

  render(): React.ReactElement {
    const { deltaOps } = this.props;
    return <PreviewContent {...this.getOtherProps()} content={this.escape(delta2Html(toJS(deltaOps)))} />;
  }
}

export default RichTextViewer;
