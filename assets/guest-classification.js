// Role vocabulary shared by explicit declarations and guest-attributed descriptions.
// Each role is mapped to its public collection by discovery.js.
export const roleTerms = {
  Athlete: 'athlete|(?:professional |international )?(?:cricketer|cricket player|footballer|soccer player|basketball player|tennis player|baseball player|rugby player)',
  Coach: '(?:(?:head|assistant|batting|bowling|fielding|cricket|football|soccer|basketball|tennis|baseball|rugby|performance) )*coach',
  Mentor: '(?:player |athlete )?mentor',
  Presenter: '(?:sports |cricket |tv |television |radio )?(?:presenter|anchor)',
  Broadcaster: '(?:sports |cricket |tv |television |radio )?broadcaster|radio jockey',
  Commentator: '(?:sports |cricket |match |play.by.play )?commentator',
  'Content Creator': '(?:digital |sports |cricket )?content creator|youtuber|streamer',
  Podcaster: 'podcaster|podcast host',
  Journalist: '(?:sports |cricket |broadcast )?(?:journalist|reporter|correspondent)',
  Analyst: '(?:sports |cricket |performance |data |video |tactical |nfl |nba )?analyst',
  Founder: '(?:co[- ]?)?founder',
  Entrepreneur: '(?:sports |serial )?entrepreneur',
  'Sports Administrator': '(?:sports?|cricket) administrator',
  'Sports Executive': '(?:sports?|cricket) executive|(?:sporting|technical|athletic) director',
  'Team Owner': '(?:team|club|franchise) (?:co[- ]?)?owner',
  'Sports Physiotherapist': '(?:(?:sports?|cricket|team) )?(?:physiotherapist|physical therapist|physio|physiotherapy (?:specialist|practitioner))',
  'Sports Psychologist': '(?:sports?|performance) psychologist',
  Umpire: '(?:cricket |match )?umpire',
  Referee: '(?:match |football |soccer )?referee',
  'Athlete Agent': '(?:sports?|athlete|player) agent',
  'Athlete Manager': '(?:athlete|player) manager',
  'Talent Scout': '(?:talent|player|sports?|cricket) scout',
  'Sports Photographer': '(?:sports?|cricket) photographer',
  'Team Operations Professional': '(?:team|club) operations (?:professional|manager|coordinator|director)',
  'Strength & Conditioning Specialist': 'strength (?:and|&) conditioning (?:specialist|coach)',
  'Equipment Specialist': '(?:sports? )?equipment (?:specialist|manager)|kit manager',
  'Sports Industry Specialist': 'sports industry specialist',
};

const normalize = (value) => String(value ?? '').normalize('NFKC').replace(/[‐‑]/g, ' ').replace(/\s+/g, ' ').trim();
const patterns = Object.entries(roleTerms).map(([role, terms]) => [role, new RegExp(`^(?:${terms})(?![\\p{L}\\p{N}-])`, 'iu')]);
const qualifier = /^(?:(?:a|an|the|former|current|retired|professional|licensed|registered|certified|lead|senior|also)\s+)*/i;

export function declaredProfession(value) {
  const phrase = normalize(value).replace(/[.]+$/, '').replace(/s$/i, '');
  if (/^(?:sports? )?physiotherapy$/i.test(phrase)) return 'Sports Physiotherapist';
  return patterns.find(([, pattern]) => pattern.exec(phrase)?.[0].length === phrase.length)?.[0];
}

// Parse only the leading role or role list in an attribution. A topic or a third
// party elsewhere in the sentence is insufficient evidence.
function attributedRoles(value) {
  const roles = [];
  let phrase = value;
  while (phrase) {
    phrase = phrase.replace(qualifier, '');
    const match = patterns.map(([role, pattern]) => [role, phrase.match(pattern)?.[0]])
      .filter(([, term]) => term).sort((a, b) => b[1].length - a[1].length)[0];
    if (!match) break;
    const rest = phrase.slice(match[1].length);
    // Reject modifiers such as "coach training" and "physiotherapist's advice".
    if (rest && !/^(?:[,.:;!?|()–—]|\s+(?:and|at|for|of|with|who|whose|from|joins|shares|discusses|to discuss)\b|\s+&\s)/i.test(rest)) break;
    roles.push(match[0]);
    const next = rest.match(/^(?:,\s*(?:and\s+)?|\s+(?:and|&)\s+)(.+)$/i);
    phrase = next?.[1] ?? '';
  }
  return roles;
}

export function inferGuestRoles({ guest, title, descriptions, role }) {
  const evidence = [role].filter(Boolean).map(normalize);
  const name = normalize(guest).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (guest !== title && name) {
    const practice = new RegExp(`(?:^|[.!?]\\s+)${name} (?:works|worked|practices|practiced) (?:in )?(?:sports? )?physiotherapy\\b`, 'iu');
    const bio = new RegExp(`(?:^|[.!?]\\s+)${name}\\s+(?:is |was |works as |worked as |serves as |served as )|(?:^|[^\\p{L}\\p{N}])${name},\\s*`, 'giu');
    for (const description of descriptions) {
      const text = normalize(description);
      if (practice.test(text)) evidence.push('Sports Physiotherapist');
      for (const match of text.matchAll(bio)) evidence.push(text.slice(match.index + match[0].length));
    }
    const guestSegment = new RegExp(`^${name}$`, 'iu');
    const withGuest = new RegExp(`\\s+(?:with|featuring|feat\\.?|ft\\.?) ${name}$`, 'iu');
    const segments = normalize(title).split(/\s*[|:–—]\s*/);
    const hasGuestCredit = segments.some((part) => guestSegment.test(part));
    for (const part of segments) {
      const headline = part.replace(withGuest, '');
      if (!hasGuestCredit && headline === part) continue;
      // A career title attached to the named guest can establish a role.
      const career = headline.match(/^(?:life|(?:(?:my|their|his|her|a) )?(?:career|journey)) as (.+)$/i);
      if (/^(?:a |my |their |his |her )?(?:career|journey) in (?:sports? )?physiotherapy$/i.test(headline)) {
        evidence.push('Sports Physiotherapist');
      }
      evidence.push((career?.[1] ?? headline).replace(/^(?:an? )?international /i, ''));
    }
  }
  return [...new Set(evidence.flatMap(attributedRoles))];
}
