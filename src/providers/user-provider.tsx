'use client';

import { type ReactNode, createContext, useState, useContext } from 'react';
import { useStore } from 'zustand';

import { type UserStore, createUserStore } from '@/stores/user-store';

export type UserStoreApi = typeof createUserStore;

export const UserStoreContext = createContext<UserStoreApi | undefined>(undefined);

export interface UserStoreProviderProps {
  children: ReactNode
}

export const UserStoreProvider = ({ children }: UserStoreProviderProps) => {
  const [userStore] = useState<UserStoreApi>(() => createUserStore);

  return (
    <UserStoreContext.Provider value={userStore}>
      {children}
    </UserStoreContext.Provider>
  );
};

export const useUserStore = <T,>(selector: (state: UserStore) => T): T => {
  const userStore = useContext(UserStoreContext);
  if (!userStore) {
    throw new Error('useUserStore must be used within a UserStoreProvider');
  }
  return useStore(userStore, selector);
};
