import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import './mock-next-navigation';
import { routerPush, routerReplace, setTestPathname } from './mock-next-navigation';

beforeEach(() => {
  routerReplace.mockClear();
  routerPush.mockClear();
  setTestPathname('/');
});

afterEach(() => {
  cleanup();
});
