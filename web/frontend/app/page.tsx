import { createSeoMetadata, HOME_DESCRIPTION, HOME_TITLE } from '../src/lib/seo';
import HomePage from '../src/features/home/pages/HomePage';
export const metadata = createSeoMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: '/' });


export default function Page() { return <HomePage />; }
