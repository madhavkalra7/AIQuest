import { API_URL } from './api';
// Shared quest-completion + progression persistence.
// Mirrors the inline logic in WorkspacePage's pipeline flow so that the new
// mini-game worlds (Librarian, etc.) award XP/coins and unlock the next world
// through exactly the same rules.

function levelForXp(xp: number, fallback: string): string {
  if (xp >= 300) return 'AI Architect';
  if (xp >= 150) return 'Agent Builder';
  if (xp >= 50) return 'Prompt Wizard';
  return fallback;
}

export interface CompleteQuestOptions {
  questId: string;
  rewardXp?: number;
  rewardCoins?: number;
  isGuest: boolean;
  getToken: () => Promise<string | null>;
}

/**
 * Persist completion of a quest. Returns true on success.
 * Guest → localStorage. Clerk → backend progress API.
 */
export async function completeQuest({
  questId,
  rewardXp = 50,
  rewardCoins = 20,
  isGuest,
  getToken,
}: CompleteQuestOptions): Promise<boolean> {
  if (isGuest) {
    const localCompleted = JSON.parse(localStorage.getItem('aiquest_completed_quests') || '[]');
    if (!localCompleted.includes(questId)) {
      localCompleted.push(questId);
      localStorage.setItem('aiquest_completed_quests', JSON.stringify(localCompleted));

      const localXp = Number(localStorage.getItem('aiquest_user_xp') || '35') + rewardXp;
      const localCoins = Number(localStorage.getItem('aiquest_user_coins') || '120') + rewardCoins;
      const newLevel = levelForXp(localXp, localStorage.getItem('aiquest_user_level') || 'AI Explorer');

      localStorage.setItem('aiquest_user_xp', localXp.toString());
      localStorage.setItem('aiquest_user_coins', localCoins.toString());
      localStorage.setItem('aiquest_user_level', newLevel);
    }
    return true;
  }

  try {
    const token = await getToken();
    const response = await fetch(`${API_URL}/api/auth/progress`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ xpToAdd: rewardXp, coinsToAdd: rewardCoins, questId }),
    });
    return response.ok;
  } catch (err) {
    console.error('Failed to sync quest progress:', err);
    return false;
  }
}
