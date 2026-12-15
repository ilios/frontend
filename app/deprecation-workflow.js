import setupDeprecationWorkflow from 'ember-cli-deprecation-workflow';

/**
 * Docs: https://github.com/ember-cli/ember-cli-deprecation-workflow
 */
setupDeprecationWorkflow({
  /**
    false by default, but if a developer / team wants to be more aggressive about being proactive with
    handling their deprecations, this should be set to "true"
  */
  throwOnUnhandled: true,
  workflow: [
    /* ... handlers ... */
    /* to generate this list, run your app for a while (or run the test suite),
     * and then run in the browser console:
     *
     *    deprecationWorkflow.flushDeprecations()
     *
     * And copy the handlers here
     */
    /* example: */
    /* { handler: 'silence', matchId: 'template-action' }, */
    { handler: 'silence', matchId: 'deprecate-array-computed-macros' },
    { handler: 'silence', matchId: 'deprecate-array-proxy' },
    { handler: 'silence', matchId: 'deprecate-computed-macros' },
    { handler: 'silence', matchId: 'deprecate-ember-array-a' },
    { handler: 'silence', matchId: 'deprecate-ember-utils' },
    { handler: 'silence', matchId: 'deprecate-mixins' },
    { handler: 'silence', matchId: 'deprecate-object-proxy' },
    { handler: 'silence', matchId: 'deprecate-promise-proxy-mixin' },
    { handler: 'silence', matchId: 'ember-simple-auth.configuration-resolver' },
    { handler: 'silence', matchId: 'ember-simple-auth.session-main' },
    { handler: 'silence', matchId: 'warp-drive:deprecate-legacy-request-methods' },
  ],
});
