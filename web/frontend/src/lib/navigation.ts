export interface NavItem {
  label: string;
  to: string;
}

export const primaryNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'The room', to: '/room' },
  { label: 'How it works', to: '/#approach' },
  { label: 'About', to: '/about' },
];

export const footerNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Classroom', to: '/classroom' },
  { label: 'Profile', to: '/profile' },
  { label: 'About', to: '/about' },
  { label: 'Sign in', to: '/signin' },
];
