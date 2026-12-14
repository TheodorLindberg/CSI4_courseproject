// Runs the real recommender (src/engine) on catalogue + personas JSON read from stdin and prints the playlists.
// Used by the review tool so edits can be previewed before saving. Needs Node 23.6+ (built-in TypeScript stripping).
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (err) {
      if (specifier.startsWith('.') && !specifier.endsWith('.ts')) return next(`${specifier}.ts`, context);
      throw err;
    }
  },
});

const { recommend } = await import('../src/engine/recommend.ts');
const { DEFAULT_CONFIG } = await import('../src/engine/config.ts');

let input = '';
for await (const chunk of process.stdin) input += chunk;
const { catalogue, personas } = JSON.parse(input);

const out = personas.map((p) => {
  const r = recommend(p.answers, catalogue.courses, catalogue.taxonomy, DEFAULT_CONFIG);
  return {
    id: p.id,
    name: p.name,
    groups: r.groups.map((g) => ({
      title: g.title,
      items: g.items.map((i) => ({ id: i.course.id, title: i.course.title, score: i.score, why: i.why, caveats: i.caveats })),
    })),
    excluded: r.excluded.map((e) => ({ id: e.course.id, title: e.course.title, reasons: e.reasons })),
  };
});
process.stdout.write(JSON.stringify(out));
