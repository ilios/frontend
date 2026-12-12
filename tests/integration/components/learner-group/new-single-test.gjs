import { render } from '@ember/test-helpers';
import a11yAudit from 'ember-a11y-testing/test-support/audit';
import NewSingle from 'frontend/components/learner-group/new-single';
import noop from 'frontend/helpers/noop';
import { setupRenderingTest } from 'frontend/tests/helpers';
import { component } from 'frontend/tests/pages/components/learner-group/new-single';
import { module, test } from 'qunit';

module('Integration | Component | learner-group/new-single', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders without fill mode', async function (assert) {
    await render(<template><NewSingle @save={{(noop)}} @cancel={{(noop)}} /></template>);
    assert.ok(component.isVisible);
    assert.notOk(component.canFill);
    await a11yAudit(this.element);
  });

  test('it renders with fill mode false', async function (assert) {
    await render(
      <template>
        <NewSingle @save={{(noop)}} @cancel={{(noop)}} @fillModeSupported={{false}} />
      </template>,
    );
    assert.ok(component.isVisible);
    assert.notOk(component.canFill);
    await a11yAudit(this.element);
  });

  test('save', async function (assert) {
    this.set('save', (title, fill) => {
      assert.step('save called');
      assert.strictEqual(title, 'new group');
      assert.false(fill);
    });
    await render(
      <template>
        <NewSingle @save={{this.save}} @cancel={{(noop)}} @fillModeSupported={{true}} />
      </template>,
    );
    await component.title.set('new group');
    await component.save();
    assert.verifySteps(['save called']);
  });

  test('cancel', async function (assert) {
    this.set('cancel', () => {
      assert.step('cancel called');
    });
    await render(
      <template>
        <NewSingle @save={{(noop)}} @cancel={{this.cancel}} @fillModeSupported={{true}} />
      </template>,
    );
    await component.cancel();
    assert.verifySteps(['cancel called']);
  });

  test('pressing Enter in title input submits form', async function (assert) {
    this.set('save', (title, fill) => {
      assert.step('save called');
      assert.strictEqual(title, 'new group');
      assert.false(fill);
    });
    await render(
      <template>
        <NewSingle @save={{this.save}} @cancel={{(noop)}} @fillModeSupported={{true}} />
      </template>,
    );
    await component.title.set('new group');
    await component.title.submit();
    assert.verifySteps(['save called']);
  });

  test('pressing Escape in title input closes form', async function (assert) {
    this.set('cancel', () => {
      assert.step('cancel called');
    });
    await render(
      <template>
        <NewSingle @save={{(noop)}} @cancel={{this.cancel}} @fillModeSupported={{true}} />
      </template>,
    );
    await component.title.cancel();
    assert.verifySteps(['cancel called']);
  });

  test('save filled', async function (assert) {
    this.set('save', (title, fill) => {
      assert.step('save called');
      assert.strictEqual(title, 'new group');
      assert.true(fill);
    });
    await render(
      <template>
        <NewSingle @save={{this.save}} @cancel={{(noop)}} @fillModeSupported={{true}} />
      </template>,
    );
    await component.title.set('new group');
    assert.ok(component.canFill);
    await component.fillWithCohort();
    await component.save();
    assert.verifySteps(['save called']);
  });

  test('validation fails if title is too short', async function (assert) {
    await render(<template><NewSingle @save={{(noop)}} @cancel={{(noop)}} /></template>);
    assert.notOk(component.hasError);
    await component.title.set('a');
    await component.save();
    assert.strictEqual(component.title.error, 'Title is too short (minimum is 3 characters)');
  });

  test('validation fails if title is too long', async function (assert) {
    await render(<template><NewSingle @save={{(noop)}} @cancel={{(noop)}} /></template>);
    assert.notOk(component.hasError);
    await component.title.set('0123456789'.repeat(21));
    await component.save();
    assert.strictEqual(component.title.error, 'Title is too long (maximum is 60 characters)');
  });
});
