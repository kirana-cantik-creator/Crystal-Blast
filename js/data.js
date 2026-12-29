/* data.js — memuat data JSON statis (level, dunia, misi, hadiah). */
export const D = { levels: [], worlds: [], moveScale: 1, missions: null, rewards: null };

export async function loadData() {
  const get = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error('Gagal memuat ' + p); return r.json(); };
  const [levels, worlds, missions, rewards] = await Promise.all([
    get('data/levels.json'), get('data/worlds.json'), get('data/missions.json'), get('data/rewards.json')
  ]);
  D.levels = levels; D.worlds = worlds.worlds; D.moveScale = worlds.moveScale || 1; D.missions = missions; D.rewards = rewards;
  return D;
}
