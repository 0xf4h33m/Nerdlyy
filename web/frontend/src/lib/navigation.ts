export interface NavItem {
  label: string;
  to: string;
}

export const primaryNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Subjects', to: '/subjects' },
  { label: 'Practice Labs', to: '/labs' },
  { label: 'Physics Playground', to: '/playground' },
  { label: 'Python IDE', to: '/ide' },
  { label: 'Live Arena', to: '/arena' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'The room', to: '/room' },
  { label: 'About', to: '/about' },
];

export const footerNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Subjects', to: '/subjects' },
  { label: 'Physics', to: '/physics' },
  { label: 'Computer Science', to: '/computer' },
  { label: 'Physics Playground', to: '/playground' },
  { label: 'Python IDE', to: '/ide' },
  { label: 'Python Track', to: '/python' },
  { label: 'Practice Labs', to: '/labs' },
  { label: 'Code Studio', to: '/studio' },
  { label: 'Live Arena', to: '/arena' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Classroom', to: '/classroom' },
  { label: 'Profile', to: '/profile' },
  { label: 'About', to: '/about' },
  { label: 'Sign in', to: '/signin' },
];
