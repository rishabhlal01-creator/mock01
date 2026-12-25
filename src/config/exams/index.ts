import type { ExamConfig } from '../../engine/types';
import { cat } from './cat';
import { ibpsCsaMains } from './ibps-csa-mains';
import { sscCglTier1 } from './ssc-cgl-tier1';
import { xat } from './xat';

/** Every exam the app can analyse, in the order shown. Add new ones at the end: the first is the default. */
export const exams: ExamConfig[] = [sscCglTier1, ibpsCsaMains, xat, cat];

export const findExam = (id: string | null | undefined): ExamConfig | undefined => exams.find((e) => e.id === id);
