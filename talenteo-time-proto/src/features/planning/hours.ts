import { status } from '../../theme';

/** Hours colour (Figma: text-tertiary), warning once the planned hours exceed the contract. */
export const hoursColor = (h: { worked: number; target: number }) =>
  h.worked > h.target ? status.warning.text : 'grey.600';
