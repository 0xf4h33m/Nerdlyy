export interface NavItem {
  label: string;
  to: string;
}

export const primaryNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Subjects', to: '/subjects' },
  { label: 'Python IDE', to: '/ide' },
  { label: 'Live Arena', to: '/arena' },
  { label: 'nerdlyy.tech Paths', to: '/paths' },
  { label: 'Test Yourself', to: '/test-yourself' },
  { label: 'nerdlyy.tech Connect', to: '/connect' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Classroom', to: '/room' },
  { label: 'About', to: '/about' },
];

export const footerNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Subjects', to: '/subjects' },
  { label: 'Physics', to: '/physics' },
  { label: 'Maths', to: '/maths' },
  { label: 'Maths Labs', to: '/maths/labs' },
  { label: 'Computer Science', to: '/computer' },
  { label: 'Python IDE', to: '/ide' },
  { label: 'Python Track', to: '/python' },
  { label: 'Live Arena', to: '/arena' },
  { label: 'nerdlyy.tech Paths', to: '/paths' },
  { label: 'Test Yourself', to: '/test-yourself' },
  { label: 'nerdlyy.tech Connect', to: '/connect' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Achievements', to: '/achievements' },
  { label: 'Classroom', to: '/room' },
  { label: 'About', to: '/about' },
  { label: 'Sign in', to: '/signin' },
];
