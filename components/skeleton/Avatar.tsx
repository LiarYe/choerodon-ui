import { FunctionComponent, memo, useContext } from 'react';
import omit from 'lodash/omit';
import classNames from 'classnames';
import Element, { SkeletonElementProps } from './Element';
import ConfigContext from '../config-provider/ConfigContext';

export interface AvatarProps extends Omit<SkeletonElementProps, 'shape'> {
  shape?: 'circle' | 'square';
}

const SkeletonAvatar: FunctionComponent<AvatarProps> = function SkeletonAvatar({
  size = 'default',
  shape = 'circle',
  ...otherProps
}) {
  const props = { ...otherProps, size, shape };
  const { prefixCls: customizePrefixCls, className, active } = props;
  const { getPrefixCls } = useContext(ConfigContext);
  const prefixCls = getPrefixCls('skeleton', customizePrefixCls);
  const cls = classNames(prefixCls, className, `${prefixCls}-element`, {
    [`${prefixCls}-active`]: active,
  });
  return (
    <div className={cls}>
      <Element prefixCls={`${prefixCls}-avatar`} {...omit(props, ['prefixCls'])} />
    </div>
  );
};

SkeletonAvatar.displayName = 'SkeletonAvatar';

const MemoSkeletonAvatar: typeof SkeletonAvatar = memo(SkeletonAvatar);


export default MemoSkeletonAvatar;
