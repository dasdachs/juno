import { createContext, useContext } from 'react';
import type { Services } from './types';

const ServicesContext = createContext<Services | null>(null);

/** Given the app's services once, in App.tsx. Tests pass their own. */
export const ServicesProvider = ServicesContext.Provider;

// eslint-disable-next-line react-refresh/only-export-components
export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used within a ServicesProvider');
  return services;
}
