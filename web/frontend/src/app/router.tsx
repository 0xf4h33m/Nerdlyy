import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { SiteLayout } from '../components/layout/SiteLayout';
import HomePage from '../features/home/pages/HomePage';
import NotFoundPage from '../features/not-found/pages/NotFoundPage';

const AboutPage = lazy(() => import('../features/about/pages/AboutPage'));
const ClassroomPage = lazy(() => import('../features/classroom/pages/ClassroomPage'));
const StudioPage = lazy(() => import('../features/studio/pages/StudioPage'));
const PythonTrackPage = lazy(() => import('../features/python/pages/PythonTrackPage'));
const PracticeLabsPage = lazy(() => import('../features/labs/pages/PracticeLabsPage'));
const ArenaPage = lazy(() => import('../features/arena/pages/ArenaPage'));
const SignInPage = lazy(() => import('../features/auth/pages/SignInPage'));

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="classroom" element={<ClassroomPage />} />
        <Route path="studio" element={<StudioPage />} />
        <Route path="python" element={<PythonTrackPage />} />
        <Route path="labs" element={<PracticeLabsPage />} />
        <Route path="arena" element={<ArenaPage />} />
        <Route path="signin" element={<SignInPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
