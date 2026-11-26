import {
  Building2, LayoutDashboard, ListChecks, PlusCircle, Route, Ticket, TrainFront, UserRound, Users, type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/types';

export interface NavItem { href: string; label: string; icon: LucideIcon }
export interface NavGroup { label: string; items: NavItem[] }

export const ROLE_HOME: Record<Role, string> = {
  passenger: '/account/bookings',
  operator: '/operator',
  admin: '/admin',
};

export const ROLE_LABEL: Record<Role, string> = { passenger: 'Passenger', operator: 'Operator', admin: 'Admin' };

const TRAVEL: NavGroup = {
  label: 'My travel',
  items: [
    { href: '/account/bookings', label: 'My bookings', icon: Ticket },
    { href: '/account/profile', label: 'Profile', icon: UserRound },
  ],
};

const OPERATIONS: NavGroup = {
  label: 'Operations',
  items: [
    { href: '/operator', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/operator/trains', label: 'My trains', icon: TrainFront },
    { href: '/operator/trains/new', label: 'Add train', icon: PlusCircle },
    { href: '/operator/trips', label: 'My trips', icon: Route },
  ],
};

const ADMIN: NavGroup = {
  label: 'Administration',
  items: [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard },
    { href: '/admin/trains', label: 'Train approvals', icon: ListChecks },
    { href: '/admin/stations', label: 'Stations', icon: Building2 },
    { href: '/admin/users', label: 'Users', icon: Users },
    { href: '/admin/bookings', label: 'Bookings', icon: Ticket },
  ],
};

/** Operator can do everything a passenger can; admin can do everything. */
export const NAV: Record<Role, NavGroup[]> = {
  passenger: [TRAVEL],
  operator: [OPERATIONS, TRAVEL],
  admin: [ADMIN, OPERATIONS, TRAVEL],
};
