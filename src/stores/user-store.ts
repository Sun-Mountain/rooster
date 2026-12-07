import { createStore } from 'zustand/vanilla';

export type UserAddress = {
  street1?: string;
  street2?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
}

export type UserEmergencyContact = {
  name?: string;
  relationship?: string;
  phone?: string;
}

export type UserState = {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  address: UserAddress;
  emergencyContact: UserEmergencyContact;
  profileActive?: boolean;
  role?: 'USER' | 'ADMIN' | 'SUPER';
}

export type UserActions = {
  updateUser: (user: Partial<UserState>) => void;
  setUser: (user: UserState) => void;
  clearUser: () => void;
}

export type UserStore = UserState & UserActions;

export const defaultUserState: UserState = {
  id: '',
  firstName: '',
  lastName: '',
  name: '',
  email: '',
  address: {},
  emergencyContact: {},
};

export const createUserStore = createStore<UserStore>((set) => ({
  ...defaultUserState,
  updateUser: (user) => set((state) => ({ ...state, ...user })),
  setUser: (user) => set((state) => ({ ...state, ...user })),
  clearUser: () => set((state) => ({ ...state, ...defaultUserState })),
}));