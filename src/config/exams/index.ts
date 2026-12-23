import type { ExamConfig } from '../../engine/types';
import { sscCglTier1 } from './ssc-cgl-tier1';

/** Every exam the app can analyse. Add a new one here. */
export const exams: ExamConfig[] = [sscCglTier1];

/** The app shows one exam for now; screens take it from here. */
export const exam = exams[0];
