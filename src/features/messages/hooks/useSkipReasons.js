import { useStatusWords } from '@/features/people';
import { SKIP_REASONS } from '../utils/labels';

/**
 * Why someone's copy wasn't sent, in words, by the API's skip_reason:
 * declining follow-up reads as the church calls it (phase M).
 * @returns {Record<string, string>}
 */
export function useSkipReasons() {
  const words = useStatusWords();
  return { ...SKIP_REASONS, declined_follow_up: words.stop('declined_follow_up') };
}
