import placements from 'choerodon-ui/lib/rc-components/tooltip/placements';
import getPlacements, { getOverflowOptions } from 'choerodon-ui/lib/tooltip/placements';
import type { AdjustOverflow, PlacementsConfig } from 'choerodon-ui/lib/tooltip/placements';

export type { AdjustOverflow, PlacementsConfig };

const rcPlacements: Record<string, { points: string[]; overflow: AdjustOverflow; offset: number[]; targetOffset: number[] }> = placements;

export {
  rcPlacements,
  getOverflowOptions,
  getPlacements as default,
};
