import type { IKernelApiContract } from '../contracts/kernelApi';
import { getAccessToken } from './accessTokenProvider';
import { HttpKernelService } from './httpKernelService';
import { LocalMockKernelService } from './mockKernelService';

const mode = import.meta.env.VITE_NEXORA_BACKEND_MODE ?? 'demo';
const baseUrl = import.meta.env.VITE_NEXORA_API_BASE_URL ?? '';

export const kernelBackendMode: 'demo' | 'api' = mode === 'api' ? 'api' : 'demo';

export const kernelService: IKernelApiContract = kernelBackendMode === 'api'
  ? new HttpKernelService(baseUrl, getAccessToken)
  : new LocalMockKernelService();
