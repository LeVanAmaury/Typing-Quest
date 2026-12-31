import type { Lang, WordPool } from '../types/game';

export const WORDLISTS: Record<Lang, Record<WordPool, string[]>> = {
  fr: {
    simple: [
      'le', 'de', 'un', 'être', 'et', 'à', 'il', 'avoir', 'que', 'pour', 'ne', 'pas',
      'dans', 'sur', 'qui', 'elle', 'se', 'avec', 'ce', 'en', 'vous', 'plus', 'son',
      'comme', 'par', 'faire', 'ou', 'nous', 'sa', 'au', 'dire', 'tout', 'me', 'mais',
      'lui', 'on', 'pouvoir', 'une', 'ses', 'leur', 'voir', 'aller', 'du', 'bien',
      'sans', 'très', 'juste', 'aussi', 'votre', 'mon', 'ces', 'vouloir', 'avant',
      'savoir', 'personne', 'temps', 'autre', 'encore', 'chose', 'nouveau', 'passer',
      'prendre', 'venir', 'jour', 'homme', 'femme', 'après', 'trouver', 'donner',
      'monde', 'grand', 'petit', 'même', 'devoir', 'parler', 'mettre', 'toujours',
      'jamais', 'pendant', 'rester', 'sortir', 'vieux', 'premier', 'dernier', 'main',
      'vie', 'attendre', 'laisser', 'penser', 'regarder', 'comprendre', 'alors',
      'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
      'merci', 'bonjour', 'soir', 'matin', 'beau', 'fort', 'seul', 'jeune', 'air',
      'eau', 'feu', 'terre', 'ciel', 'maison', 'porte', 'table', 'amour', 'enfant',
      'ville', 'rue', 'moment', 'gens', 'pays', 'point', 'partie', 'groupe', 'place',
      'fin', 'mot', 'raison', 'besoin', 'envie', 'voix', 'lumière', 'nuit', 'soleil',
      'force', 'guerre', 'paix', 'roi', 'reine', 'forge', 'épée', 'bouclier', 'lame',
      'magie', 'sort', 'rune', 'donjon', 'dragon', 'golem', 'ombre', 'étoile', 'flamme',
      'foudre', 'glace', 'vent', 'roche', 'pierre', 'cristal', 'or', 'acier', 'argent',
      'trésor', 'coffre', 'carte', 'boussole', 'camp', 'tente', 'tour', 'grimoire',
      'parchemin', 'encre', 'plume', 'couronne', 'armure', 'casque', 'cape', 'arc',
      'flèche', 'hache', 'marteau', 'enclume', 'potion', 'élixir', 'héros', 'quête',
      'gloire', 'courage', 'destin', 'horizon', 'forêt', 'grotte', 'volcan', 'abîme',
      'gardien', 'monstre', 'spectre', 'légende', 'mythe', 'oracle', 'sanctuaire',
      'clavier', 'vitesse', 'frappe', 'rythme', 'combo', 'précis', 'rapide', 'ardeur',
      'souverain', 'citadelle', 'bastion', 'lanterne', 'sentier', 'nuage', 'tempête',
    ],
    punctuation: [
      'bonjour,', 'silence!', 'attention:', 'vite;', 'vraiment?', 'oui,', 'non!',
      "d'accord.", "c'est", "l'épée", "l'ombre", "d'acier", "j'arrive!", 'ah,',
      'halte!', 'fuis!', 'tiens:', 'voici;', 'pourquoi?', 'jamais.', 'toujours!',
      'forge,', 'feu;', 'fer:', 'chaud!', 'rouge,', 'sombre.', "l'or", "l'eau",
      'roi:', 'reine,', 'prince!', 'garde;', "l'oracle", 'dit:', '"cours!"',
      '"frappe!"', '(vite)', '(calme)', '100%!', 'hp-10', 'crit+5', 'xp:50',
      'mais,', 'donc;', 'or,', 'ni!', 'car:', 'hélas...', 'bravo!', 'encre,',
      'plume.', 'grimoire:', 'sort!', 'rune;', 'étoile,', 'lune.', 'nuit?',
      'ténèbres,', 'lumière!', 'dragon:', 'foudre;', 'glace.', "d'or", "qu'il",
    ],
    numbers: [
      '42', '100', '2026', '777', '314', '999', '128', '256', '512', '1024',
      '2048', '7', '13', '21', '34', '55', '89', '144', '2025', '007',
      'lv10', 'hp50', 'xp99', 'x2', 'x5', 'v2.4', 'p100', 'no.1', 'atk+8', 'def+4',
      '123', '456', '789', '360', '180', '90', '404', '500', '808', '909',
      '1999', '2000', '1337', '3.14', '99.9', '50%', '75%', '25%', '10-20', '3+4',
      'crit20', 'atk75', 'dmg40', 'mp120', 'sp30', 'floor7', 'wave3', 'tier9',
    ],
    code: [
      'const', 'let', 'function', 'return', 'async', 'await', 'import', 'export',
      'interface', 'type', 'class', 'extends', 'new', 'this', 'try', 'catch',
      'throw', 'if', 'else', 'switch', 'case', 'for', 'while', 'break', 'true',
      'false', 'null', 'map()', 'filter()', 'reduce()', 'useState', 'useEffect',
      'useFrame', 'fetch()', 'json()', 'console', '=>', '===', '!==', '&&', '||',
      'props', 'state', 'query', 'select', 'where', 'insert', 'update', 'table',
      'index', 'schema', 'git', 'push', 'commit', 'branch', 'vite', 'react',
      'three', 'canvas', 'shader', 'mesh', 'vector3', 'delta', 'speed', 'combo',
      'hp:100', 'id=1', 'a+b', 'fn()', 'arr[]', 'obj{}', 'env.KEY', 'npm',
    ],
    quotes: [
      'la', 'lame', 'runique', 'fend', 'les', 'ténèbres', 'sous', 'la', 'lune', 'noire.',
      'chaque', 'lettre', 'forgée', 'avec', 'précision', 'devient', 'un', 'sort', 'invincible.',
      'dans', 'le', 'sanctuaire', 'du', 'code,', 'les', 'anciens', 'murmurent', 'en', 'rythme.',
      'celui', 'qui', 'maîtrise', 'son', 'clavier', 'ne', 'craint', 'ni', 'golem', 'ni', 'dragon.',
      'la', 'forge', 'chante', 'quand', 'les', 'doigts', 'dansent', 'sans', 'hésiter.',
      'un', 'seul', 'combo', 'parfait', 'vaut', 'mille', 'coups', 'maladroits.',
      'les', 'étoiles', 'veillent', 'sur', 'le', 'héros', 'fidèle', 'à', 'son', 'rituel.',
      'au', 'coeur', 'du', 'volcan,', 'le', 'feu', 'répond', 'à', 'la', 'vitesse.',
    ],
    long_words: [
      'chevalier', 'incantation', 'catastrophe', 'labyrinthique', 'éblouissant', 'sanctuaire',
      'prophétie', 'constellation', 'alchimiste', 'crépuscule', 'métamorphose', 'impénétrable',
      'inexpugnable', 'archimage', 'citadelle', 'avalanche', 'stalactite', 'cristallin',
      'givre-éternel', 'lame-runique', 'porte-étoile', 'garde-feu', 'brise-glace', 'ténèbres',
      'souffrance', 'triomphant', 'éternité', 'mystérieux', 'invincible', 'apocalypse',
      'phosphorescent', 'résonance', 'harmonie', 'splendeur', 'vertigineux', 'glaciaire',
      'stratagème', 'chronique', 'parchemin', 'forgeron', 'ascension', 'renaissance',
      'tempête-bleue', 'voile-nocturne', 'coeur-de-givre', 'croc-acier', 'clairvoyance',
    ],
  },
  en: {
    simple: [
      'the', 'be', 'to', 'of', 'and', 'in', 'that', 'have', 'it', 'for', 'not',
      'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by',
      'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one',
      'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about',
      'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time',
      'no', 'just', 'him', 'know', 'take', 'people', 'into', 'year', 'your',
      'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now',
      'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after',
      'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new',
      'want', 'because', 'any', 'these', 'give', 'day', 'most', 'find', 'here',
      'thing', 'many', 'those', 'tell', 'very', 'woman', 'through', 'life',
      'child', 'down', 'may', 'should', 'call', 'world', 'school', 'still',
      'try', 'last', 'ask', 'need', 'too', 'feel', 'three', 'state', 'never',
      'become', 'between', 'high', 'really', 'another', 'much', 'family', 'own',
      'leave', 'put', 'old', 'while', 'mean', 'keep', 'great', 'same', 'group',
      'blade', 'shield', 'sword', 'forge', 'flame', 'frost', 'storm', 'shadow',
      'stone', 'ember', 'crown', 'armor', 'helm', 'cloak', 'arrow', 'hammer',
      'anvil', 'scroll', 'rune', 'magic', 'spell', 'quest', 'hero', 'knight',
      'mage', 'dragon', 'golem', 'ghost', 'lich', 'dungeon', 'forest', 'cavern',
      'volcano', 'crystal', 'gold', 'silver', 'steel', 'elixir', 'potion', 'glory',
      'brave', 'strike', 'dodge', 'guard', 'parry', 'slash', 'burst', 'combo',
      'rhythm', 'speed', 'focus', 'power', 'spark', 'light', 'night', 'dawn',
      'beacon', 'tower', 'citadel', 'horizon', 'oracle', 'legend', 'myth',
      'relic', 'shrine', 'portal', 'void', 'astral', 'ember', 'ember', 'swift',
    ],
    punctuation: [
      'hello,', 'silence!', 'watch:', 'fast;', 'really?', 'yes,', 'no!',
      "it's", "we're", "don't", "blade's", "hero's", 'halt!', 'run!', 'look:',
      'here;', 'why?', 'never.', 'always!', 'forge,', 'fire;', 'iron:', 'hot!',
      'red,', 'dark.', 'king:', 'queen,', 'guard!', 'mage;', 'said:', '"run!"',
      '"strike!"', '(fast)', '(calm)', '100%!', 'hp-10', 'crit+5', 'xp:50',
      'wait,', 'stop;', 'now!', 'then:', 'alas...', 'bravo!', 'ink,', 'quill.',
      'tome:', 'spell!', 'rune;', 'star,', 'moon.', 'night?', 'storm,', 'dawn!',
    ],
    numbers: [
      '42', '100', '2026', '777', '314', '999', '128', '256', '512', '1024',
      '2048', '7', '13', '21', '34', '55', '89', '144', '2025', '007',
      'lv10', 'hp50', 'xp99', 'x2', 'x5', 'v2.4', 'p100', 'no.1', 'atk+8', 'def+4',
      '123', '456', '789', '360', '180', '90', '404', '500', '808', '909',
      '1999', '2000', '1337', '3.14', '99.9', '50%', '75%', '25%', '10-20', '3+4',
      'crit20', 'atk75', 'dmg40', 'mp120', 'sp30', 'floor7', 'wave3', 'tier9',
    ],
    code: [
      'const', 'let', 'function', 'return', 'async', 'await', 'import', 'export',
      'interface', 'type', 'class', 'extends', 'new', 'this', 'try', 'catch',
      'throw', 'if', 'else', 'switch', 'case', 'for', 'while', 'break', 'true',
      'false', 'null', 'map()', 'filter()', 'reduce()', 'useState', 'useEffect',
      'useFrame', 'fetch()', 'json()', 'console', '=>', '===', '!==', '&&', '||',
      'props', 'state', 'query', 'select', 'where', 'insert', 'update', 'table',
      'index', 'schema', 'git', 'push', 'commit', 'branch', 'vite', 'react',
      'three', 'canvas', 'shader', 'mesh', 'vector3', 'delta', 'speed', 'combo',
      'hp:100', 'id=1', 'a+b', 'fn()', 'arr[]', 'obj{}', 'env.KEY', 'npm',
    ],
    quotes: [
      'the', 'runic', 'blade', 'slices', 'through', 'shadows', 'beneath', 'the', 'obsidian', 'moon.',
      'every', 'keystroke', 'forged', 'with', 'precision', 'becomes', 'an', 'unstoppable', 'spell.',
      'inside', 'the', 'code', 'sanctuary,', 'ancient', 'echoes', 'hum', 'in', 'perfect', 'rhythm.',
      'one', 'who', 'masters', 'the', 'keyboard', 'fears', 'neither', 'golem', 'nor', 'dragon.',
      'the', 'forge', 'sings', 'loudest', 'when', 'fingers', 'dance', 'without', 'hesitation.',
      'a', 'single', 'flawless', 'combo', 'outshines', 'a', 'hundred', 'hasty', 'strikes.',
      'the', 'stars', 'watch', 'over', 'every', 'hero', 'devoted', 'to', 'the', 'daily', 'ritual.',
      'deep', 'within', 'the', 'volcano,', 'ember', 'and', 'focus', 'turn', 'into', 'legend.',
    ],
    long_words: [
      'spellbinder', 'incantation', 'catastrophe', 'labyrinthine', 'shimmering', 'sanctuary',
      'prophecy', 'constellation', 'alchemist', 'twilight', 'metamorphosis', 'impenetrable',
      'unbreakable', 'archmage', 'citadel', 'avalanche', 'stalactite', 'crystalline',
      'frost-eternal', 'rune-blade', 'star-gate', 'fire-guard', 'ice-breaker', 'darkness',
      'endurance', 'triumphant', 'eternity', 'mysterious', 'invincible', 'apocalypse',
      'phosphorescent', 'resonance', 'harmony', 'splendor', 'vertiginous', 'glacial',
      'stratagem', 'chronicle', 'parchment', 'blacksmith', 'ascension', 'rebirth',
      'blue-tempest', 'night-veil', 'frost-heart', 'steel-fang', 'clairvoyance',
    ],
  },
};

export const SPELL_WORDS: Record<Lang, string[]> = {
  fr: [
    'foudre', 'suprematie', 'incantation', 'eclat', 'cataclysme', 'tempête',
    'astrale', 'phoenix', 'meteor', 'obsidian', 'eclipse', 'excalibur',
    'nova', 'arcane', 'titan', 'vortex', 'verdict', 'solstice',
  ],
  en: [
    'thunder', 'supremacy', 'incantation', 'radiance', 'cataclysm', 'tempest',
    'astral', 'phoenix', 'meteor', 'obsidian', 'eclipse', 'excalibur',
    'nova', 'arcane', 'titan', 'vortex', 'verdict', 'solstice',
  ],
};

export const BOSS_EXTREME_WORDS: Record<Lang, string[]> = {
  fr: [
    'cataclysme!', "l'archimage", 'crépuscule:', 'inexpugnable', 'givre-éternel',
    'foudre+99', 'chronomètre;', 'résurrection!', 'nécromancien', 'apocalypse...',
    'stratagème?', "d'obsidienne", 'labyrinthique', 'phosphorescent', 'incantation!',
    'bouclier[+5]', 'souveraineté', 'transcendance', 'ténèbres:100', 'flamme-noire',
    "d'éternité", 'tempête-bleue!', 'impénétrable', 'métamorphose', 'constellation',
    'éclair(x3)', 'grimoire:404', 'parchemin;', 'citadelle!', 'alchimiste',
    'clairvoyance', 'vertigineux', "d'émeraude", 'malédiction!', 'runes[777]',
    'sanctuaire:', 'vortex-astral', 'prophétie?', "l'enclume", 'épée-runique',
    'archonte:v2', 'titan-encre!', 'crit+250%', 'ombre;noir', 'acier-trempé',
    'brise-glace!', 'garde-feu:', 'renaissance.',
  ],
  en: [
    'cataclysm!', "archmage's", 'twilight:', 'impenetrable', 'frost-eternal',
    'thunder+99', 'chronometer;', 'resurrection!', 'necromancer', 'apocalypse...',
    'stratagem?', "obsidian's", 'labyrinthine', 'phosphorescent', 'incantation!',
    'shield[+5]', 'sovereignty', 'transcendence', 'darkness:100', 'black-flame',
    "eternity's", 'blue-tempest!', 'unbreakable', 'metamorphosis', 'constellation',
    'bolt(x3)', 'grimoire:404', 'parchment;', 'citadel!', 'alchemist',
    'clairvoyance', 'vertiginous', "emerald's", 'malediction!', 'runes[777]',
    'sanctuary:', 'astral-vortex', 'prophecy?', "anvil's", 'rune-blade',
    'archon:v2', 'ink-titan!', 'crit+250%', 'shadow;void', 'tempered-steel',
    'ice-breaker!', 'fire-guard:', 'ascension.',
  ],
};

export type WordDifficultyLevel = 1 | 2 | 3 | 4 | 5;

export function getDifficultyWordList(
  lang: Lang,
  basePool: WordPool,
  level: WordDifficultyLevel
): string[] {
  const base = WORDLISTS[lang][basePool] ?? WORDLISTS[lang].simple;
  const longs = WORDLISTS[lang].long_words;
  const punct = WORDLISTS[lang].punctuation;
  const nums = WORDLISTS[lang].numbers;
  const code = WORDLISTS[lang].code;
  const extreme = BOSS_EXTREME_WORDS[lang];

  if (level <= 1) {
    const filtered = base.filter((w) => w.length >= 4);
    return filtered.length >= 20 ? filtered : base;
  }
  if (level === 2) {
    const mid = base.filter((w) => w.length >= 5);
    return Array.from(new Set([...(mid.length >= 16 ? mid : base), ...longs]));
  }
  if (level === 3) {
    return Array.from(new Set([...longs, ...punct]));
  }
  if (level === 4) {
    return Array.from(new Set([...longs, ...punct, ...nums, ...extreme]));
  }
  return Array.from(new Set([...extreme, ...longs, ...punct, ...code]));
}

export function getWordDifficultyLabel(level: WordDifficultyLevel, lang: Lang): string {
  if (lang === 'fr') {
    switch (level) {
      case 1:
        return 'Standard';
      case 2:
        return 'Moyens & longs';
      case 3:
        return 'Longs & ponctuation';
      case 4:
        return 'Complexes & chiffres';
      case 5:
        return 'Extrêmes (symboles & code)';
    }
  }
  switch (level) {
    case 1:
      return 'Standard';
    case 2:
      return 'Medium & long';
    case 3:
      return 'Long & punctuation';
    case 4:
      return 'Complex & numbers';
    case 5:
      return 'Extreme (symbols & code)';
  }
}
