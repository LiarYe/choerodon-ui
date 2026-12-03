import placements from 'choerodon-ui/lib/rc-components/tooltip/placements';
import getPlacements, { AdjustOverflow, getOverflowOptions, PlacementsConfig } from 'choerodon-ui/lib/tooltip/placements';

const rcPlacements: Record<string, { points: string[]; overflow: AdjustOverflow; offset: number[]; targetOffset: number[] }> = placements;

export {
  rcPlacements,
  AdjustOverflow,
  PlacementsConfig,
  getOverflowOptions,
  getPlacements as default,
};
