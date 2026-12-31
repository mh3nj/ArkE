import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  contrastOnAccent,
  createCustomTheme,
  DEFAULT_THEME_ID,
  deleteThemeFromCollection,
  mergeAllThemes,
  MH3NJ_PRESETS,
  updateThemeInCollection,
} from './themes.ts';

test('MH3NJ_PRESETS contains all 34 light/dark themes from /themes/mh3nj-themes', () => {
  assert.equal(MH3NJ_PRESETS.length, 34);
  const families = new Set(MH3NJ_PRESETS.map((t) => t.family));
  assert.equal(families.size, 17);

  const themeDir = path.resolve(process.cwd(), 'themes/mh3nj-themes');
  for (const preset of MH3NJ_PRESETS) {
    const jsonPath = path.join(themeDir, `${preset.id}.json`);
    assert.ok(fs.existsSync(jsonPath), `Missing source theme JSON for ${preset.id}`);
    const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    assert.equal(preset.bg.toLowerCase(), parsed.colors['editor.background'].toLowerCase());
    assert.equal(preset.bg2.toLowerCase(), parsed.colors['sideBar.background'].toLowerCase());
    assert.equal(preset.fg.toLowerCase(), parsed.colors['editor.foreground'].toLowerCase());
    assert.equal(preset.accent.toLowerCase(), parsed.colors['activityBar.foreground'].toLowerCase());
    assert.equal(preset.line.toLowerCase(), parsed.colors['panel.border'].toLowerCase());
  }
});

test('Theme CRUD: add, edit preset, edit custom, delete custom, reset preset', () => {
  const custom = createCustomTheme({
    name: 'Midnight Rose',
    variant: 'dark',
    bg: '110b0e',
    bg2: '#1a1116',
    fg: '#f5ecf0',
    fgMuted: '#a08c95',
    accent: '#e05b88',
    line: '#2a1d24',
  }, 'custom-1');

  assert.equal(custom.bg, '#110b0e');
  assert.equal(custom.isCustom, true);

  let merged = mergeAllThemes({}, [custom]);
  assert.equal(merged.length, 35);

  // Edit built-in preset
  const presetEdit = updateThemeInCollection({}, [custom], {
    ...MH3NJ_PRESETS[0],
    accent: '#ff4466',
  });
  assert.equal(presetEdit.updated.isEdited, true);
  assert.equal(presetEdit.updated.isCustom, false);

  merged = mergeAllThemes(presetEdit.overrides, presetEdit.customThemes);
  assert.equal(merged.find((t) => t.id === MH3NJ_PRESETS[0].id)?.accent, '#ff4466');

  // Deleting an active custom theme falls back to DEFAULT_THEME_ID
  const deletedCustom = deleteThemeFromCollection(
    presetEdit.overrides,
    presetEdit.customThemes,
    'custom-1',
    'custom-1'
  );
  assert.equal(deletedCustom.customThemes.length, 0);
  assert.equal(deletedCustom.nextActiveId, DEFAULT_THEME_ID);

  // Deleting an edited preset reverts it back to original preset values
  const reverted = deleteThemeFromCollection(
    deletedCustom.overrides,
    deletedCustom.customThemes,
    MH3NJ_PRESETS[0].id,
    MH3NJ_PRESETS[0].id
  );
  merged = mergeAllThemes(reverted.overrides, reverted.customThemes);
  assert.equal(merged.find((t) => t.id === MH3NJ_PRESETS[0].id)?.accent, MH3NJ_PRESETS[0].accent);
});

test('contrastOnAccent picks readable dark/light ink for accents', () => {
  assert.equal(contrastOnAccent('#ef8093'), '#111111');
  assert.equal(contrastOnAccent('#c0203b'), '#ffffff');
});
