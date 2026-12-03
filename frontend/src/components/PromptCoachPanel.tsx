import { useState } from 'react';
import { motion } from 'framer-motion';
import { CRITERIA_LABELS, extractPipelineText, requestCoachReview } from '../utils/coach';
import type { CoachReview } from '../utils/coach';
import { synthAudio } from '../utils/synthAudio';

interface PromptCoachPanelProps {
  isDark: boolean;
  questId?: string;
  nodes: { id: string; type?: string; data?: any }[];
}

const VERDICT_STYLE: Record<CoachReview['verdict'], { label: string; color: string }> = {
  great: { label: 'GREAT PROMPT!', color: '#00C853' },
  good: { label: 'GOOD - ALMOST THERE', color: '#FFB300' },
  'needs-work': { label: 'KEEP BUILDING', color: '#FF5252' },
};

export default function PromptCoachPanel({ isDark, questId, nodes }: PromptCoachPanelProps) {
  const [review, setReview] = useState<CoachReview | null>(null);
  const [reviewedPrompt, setReviewedPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { prompt, inputText, contextText } = extractPipelineText(nodes);
  const promptChanged = !!review && prompt !== reviewedPrompt;

  const handleReview = async () => {
    synthAudio.playClick();
    if (!prompt) {
      setError('Add a Prompt node and write your prompt first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await requestCoachReview({ questId, prompt, inputText, contextText });
      setReview(result);
      setReviewedPrompt(prompt);
    } catch (err: any) {
      setError(err?.message || 'The coach could not be reached.');
    } finally {
      setLoading(false);
    }
  };

  const card = isDark ? 'border-border-color bg-dark-bg' : 'border-gray-200 bg-gray-50';
  const muted = isDark ? 'text-text-secondary' : 'text-gray-500';
  const verdict = review ? VERDICT_STYLE[review.verdict] : null;

  return (
    <div className="space-y-sp-3 h-full overflow-y-auto">
      <div className={`border p-3 rounded-[6px] ${card}`}>
        <h4 className="font-headline text-xs text-secondary font-bold uppercase tracking-wider mb-1">AI Prompt Coach</h4>
        <p className={`font-body text-[11px] leading-normal ${muted}`}>
          The coach grades your prompt on 5 skills and gives you one tip to make it better.
        </p>
        <div className={`border border-dashed p-2 mt-2 font-mono text-[10px] rounded-[4px] max-h-24 overflow-y-auto ${isDark ? 'border-border-color bg-dark-surface text-text-primary' : 'border-gray-300 bg-white text-black'}`}>
          <span className={`block text-[8px] uppercase ${muted}`}>YOUR PROMPT:</span>
          {prompt || <em className={muted}>No prompt yet</em>}
        </div>
        <button
          onClick={handleReview}
          disabled={loading}
          className="w-full mt-3 py-2 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white font-headline text-[10px] uppercase tracking-wider rounded-[4px] font-bold transition-colors"
        >
          {loading ? 'COACH IS READING...' : review ? 'REVIEW AGAIN' : 'REVIEW MY PROMPT'}
        </button>
        {error && <p className="mt-2 font-mono text-[10px] text-[#FF5252]">{error}</p>}
      </div>

      {review && verdict && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`border p-3 rounded-[6px] space-y-3 ${card}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-headline text-2xl font-bold" style={{ color: verdict.color }}>
                {review.total}<span className={`text-sm ${muted}`}>/{review.maxTotal}</span>
              </div>
              <div className="font-headline text-[10px] font-bold tracking-wider" style={{ color: verdict.color }}>{verdict.label}</div>
            </div>
            <span className={`font-mono text-[8px] uppercase px-2 py-1 rounded-[4px] border ${isDark ? 'border-border-color' : 'border-gray-300'} ${muted}`}>
              {review.source === 'llm' ? `GRADED BY ${review.model || 'AI'}` : 'OFFLINE RUBRIC'}
            </span>
          </div>

          <div className="space-y-1.5">
            {CRITERIA_LABELS.map(({ key, label }) => {
              const score = review.scores[key];
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className={`font-mono text-[9px] uppercase w-20 shrink-0 ${muted}`}>{label}</span>
                  <div className={`flex-grow h-2 rounded-full overflow-hidden ${isDark ? 'bg-dark-surface' : 'bg-gray-200'}`}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(score / 2) * 100}%` }}
                      transition={{ duration: 0.5 }}
                      className="h-full rounded-full"
                      style={{ background: score === 2 ? '#00C853' : score === 1 ? '#FFB300' : '#FF5252' }}
                    />
                  </div>
                  <span className={`font-mono text-[9px] w-6 text-right ${isDark ? 'text-text-primary' : 'text-black'}`}>{score}/2</span>
                </div>
              );
            })}
          </div>

          {review.strengths.length > 0 && (
            <div>
              <span className={`block font-mono text-[8px] uppercase mb-1 ${muted}`}>WHAT YOU DID WELL:</span>
              <ul className="space-y-0.5">
                {review.strengths.map(s => (
                  <li key={s} className="font-body text-[11px] text-[#00C853]">✓ {s}</li>
                ))}
              </ul>
            </div>
          )}

          <div className={`border-l-2 border-secondary pl-2 py-1 ${isDark ? 'bg-dark-surface' : 'bg-white'}`}>
            <span className={`block font-mono text-[8px] uppercase ${muted}`}>COACH TIP:</span>
            <p className={`font-body text-[12px] leading-snug ${isDark ? 'text-text-primary' : 'text-black'}`}>{review.tip}</p>
          </div>

          {promptChanged && (
            <p className={`font-mono text-[9px] ${muted}`}>You changed your prompt. Press REVIEW AGAIN to see your new score.</p>
          )}
        </motion.div>
      )}
    </div>
  );
}
