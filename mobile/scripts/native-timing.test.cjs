const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');

// Run the installed native normalizer without loading a React Native renderer.
function load(file, dependencies = {}) {
  const source = fs.readFileSync(file, 'utf8');
  const { code } = babel.transformSync(source, { filename: file, configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-typescript', '@babel/plugin-transform-modules-commonjs'] });
  const exports = {};
  vm.runInNewContext(code, { exports, require: name => {
    if (!(name in dependencies)) throw new Error(`Unexpected dependency ${name}`);
    return dependencies[name];
  }});
  return exports;
}
test('application press easing normalizes on the installed native Reanimated path', () => {
  const base = path.dirname(require.resolve('react-native-reanimated/package.json'));
  const { CubicBezierEasing } = load(path.join(base, 'src/css/easing/cubicBezier.ts'));
  const cubicBezier = (...args) => new CubicBezierEasing(...args);
  const theme = load(path.join(__dirname, '../src/aero/theme.js'), { 'react-native-reanimated': { cubicBezier } });
  const { normalizeTimingFunction } = load(path.join(base, 'src/css/native/normalization/common/settings.ts'), {
    '../../../constants': { VALID_PREDEFINED_TIMING_FUNCTIONS: ['linear', 'ease', 'ease-out'] },
    '../../../utils': { isPredefinedTimingFunction: value => ['linear', 'ease', 'ease-out'].includes(value) },
  });
  assert.throws(() => normalizeTimingFunction('cubic-bezier(0.23, 1, 0.32, 1)'), /Invalid predefined/);
  assert.equal(JSON.stringify(normalizeTimingFunction(theme.motion.ease)), JSON.stringify({ name: 'cubicBezier', x1: 0.23, y1: 1, x2: 0.32, y2: 1 }));
});
