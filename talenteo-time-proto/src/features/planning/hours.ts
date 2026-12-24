import { status } from '../../theme';

/** Hours colour, computed from the contract: under (tertiary), on target (primary), over (warning). */
export const hoursColor = (h: { worked: number; target: number }) =>
  h.worked > h.target ? status.warning.text : h.worked === h.target && h.target > 0 ? 'grey.900' : 'grey.600';
