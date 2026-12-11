import { render } from '@ember/test-helpers';
import a11yAudit from 'ember-a11y-testing/test-support/audit';
import NewMultiple from 'frontend/components/learner-group/new-multiple';
import noop from 'frontend/helpers/noop';
import { setupRenderingTest } from 'frontend/tests/helpers';
import { component } from 'frontend/tests/pages/components/learner-group/new-multiple';
import { module, test } from 'qunit';

module('Integration | Component | learner-group/new-multiple', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders', async function (assert) {
    await render(
      <template><NewMultiple @cancel={{(noop)}} @generateNewLearnerGroups={{(noop)}} /></template>,
    );
    assert.ok(component.isVisible);
    await a11yAudit(this.element);
  });

  test('save fails if number of groups is blank', async function (assert) {
    await render(
      <template><NewMultiple @cancel={{(noop)}} @generateNewLearnerGroups={{(noop)}} /></template>,
    );
    assert.notOk(component.hasError);
    await component.numberOfGroups.set('');
    await component.save();
    assert.strictEqual(component.numberOfGroups.error, 'Number of Groups must be a number');
  });

  test('save fails if number of groups is not an integer', async function (assert) {
    await render(
      <template><NewMultiple @cancel={{(noop)}} @generateNewLearnerGroups={{(noop)}} /></template>,
    );
    assert.notOk(component.hasError);
    await component.numberOfGroups.set('1.4');
    await component.save();
    assert.strictEqual(component.numberOfGroups.error, 'Number of Groups must be an integer');
  });

  test('save fails if number of groups must be positive', async function (assert) {
    await render(
      <template><NewMultiple @cancel={{(noop)}} @generateNewLearnerGroups={{(noop)}} /></template>,
    );
    assert.notOk(component.hasError);
    await component.numberOfGroups.set('0');
    await component.save();
    assert.strictEqual(
      component.numberOfGroups.error,
      'Number of Groups must be greater than or equal to 1',
    );
  });

  test('save fails if number of groups is too large', async function (assert) {
    await render(
      <template><NewMultiple @cancel={{(noop)}} @generateNewLearnerGroups={{(noop)}} /></template>,
    );
    assert.notOk(component.hasError);
    await component.numberOfGroups.set('51');
    await component.save();
    assert.strictEqual(
      component.numberOfGroups.error,
      'Number of Groups must be less than or equal to 50',
    );
  });

  test('save', async function (assert) {
    this.set('save', (num) => {
      assert.step('save called');
      assert.strictEqual(parseInt(num, 10), 13);
    });
    await render(
      <template>
        <NewMultiple @generateNewLearnerGroups={{this.save}} @cancel={{(noop)}} />
      </template>,
    );
    await component.numberOfGroups.set('13');
    await component.save();
    assert.verifySteps(['save called']);
  });

  test('cancel', async function (assert) {
    this.set('cancel', () => {
      assert.step('cancel called');
    });
    await render(
      <template>
        <NewMultiple @generateNewLearnerGroups={{(noop)}} @cancel={{this.cancel}} />
      </template>,
    );
    await component.cancel();
    assert.verifySteps(['cancel called']);
  });

  test('pressing Enter in number-of-groups field saves form', async function (assert) {
    this.set('save', (num) => {
      assert.step('save called');
      assert.strictEqual(parseInt(num, 10), 13);
    });
    await render(
      <template>
        <NewMultiple @generateNewLearnerGroups={{this.save}} @cancel={{(noop)}} />
      </template>,
    );
    await component.numberOfGroups.set('13');
    await component.numberOfGroups.submit();
    assert.verifySteps(['save called']);
  });

  test('pressing Escape in number-of-groups field closes form', async function (assert) {
    this.set('cancel', () => {
      assert.step('cancel called');
    });
    await render(
      <template>
        <NewMultiple @generateNewLearnerGroups={{(noop)}} @cancel={{this.cancel}} />
      </template>,
    );
    await component.numberOfGroups.focus();
    await component.numberOfGroups.cancel();
    assert.verifySteps(['cancel called']);
  });
});
