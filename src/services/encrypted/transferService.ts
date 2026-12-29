import { openTransfer, prepareTransfer } from '../../lib/transfer/deviceTransfer';
import type { TransferService } from '../types';

export const transferService: TransferService = {
  prepare: prepareTransfer,
  open: openTransfer,
};
