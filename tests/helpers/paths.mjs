// Project paths shared by the unit and browser tests.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CONTENT_DIR = path.join(PROJECT_DIR, 'content');
export const DIST_DIR = path.join(PROJECT_DIR, 'dist');
export const TMP_DIR = path.join(PROJECT_DIR, '.tmp');
