/** @jest-environment node */
import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { createBundleRenderer } from 'vue-server-renderer';

function deferred<T> () {
  let complete: (value: T) => void;
  const promise = new Promise<T>(resolve => { complete = resolve; });
  return { promise, resolve: (value: T) => complete(value) };
}

describe('Vue bundle renderer cache-tag isolation', () => {
  it('keeps writes across an await in each render while sharing Vue', async () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), 'core/cache-tags.ts'), 'utf8');
    const writer = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 }
    }).outputText;
    const renderer = createBundleRenderer(`
      const Vue = require('vue');
      ${writer}
      module.exports = async function (context) {
        context.sharedVue = Vue;
        bindCacheTags(context.tags);
        addCacheTag(context.name + '-before');
        context.started();
        await context.pending;
        addCacheTag(context.name + '-after');
        return new Vue({ render: h => h('div', context.name) });
      };
    `);
    const renders = ['first', 'second'].map(name => {
      const started = deferred<void>();
      const pending = deferred<void>();
      return {
        started, pending,
        context: { name, tags: new Set<string>(), started: () => started.resolve(), pending: pending.promise }
      };
    });
    const first = renderer.renderToString(renders[0].context);
    await Promise.race([renders[0].started.promise, first.then(() => { throw new Error('First render did not start'); })]);
    const second = renderer.renderToString(renders[1].context);
    await Promise.race([renders[1].started.promise, second.then(() => { throw new Error('Second render did not start'); })]);
    renders.forEach(render => render.pending.resolve());
    await Promise.all([first, second]);

    expect(renders[0].context['sharedVue']).toBe(renders[1].context['sharedVue']);
    for (const { context } of renders) {
      expect([...context.tags].sort()).toEqual([`${context.name}-after`, `${context.name}-before`]);
    }
  });
});
