import { array } from '@ember/helper';
import { render } from '@ember/test-helpers';
import NewSession from 'frontend/components/new-session';
import noop from 'frontend/helpers/noop';
import { setupRenderingTest } from 'frontend/tests/helpers';
import { setupMSW } from 'frontend/tests/msw';
import { component } from 'frontend/tests/pages/components/new-session';
import { module, test } from 'qunit';

module('Integration | Component | new session', function (hooks) {
  setupRenderingTest(hooks);
  setupMSW(hooks);

  hooks.beforeEach(async function () {
    const sessionType = await this.server.create('session-type');
    const sessionType2 = await this.server.create('session-type');
    this.sessionType = await this.owner
      .lookup('service:store')
      .findRecord('session-type', sessionType.id);
    this.sessionType2 = await this.owner
      .lookup('service:store')
      .findRecord('session-type', sessionType2.id);
  });

  test('it renders', async function (assert) {
    this.set('sessionTypes', [this.sessionType, this.sessionType2]);
    await render(
      <template>
        <NewSession @save={{(noop)}} @cancel={{(noop)}} @sessionTypes={{this.sessionTypes}} />
      </template>,
    );
    assert.strictEqual(component.sessionTypes.length, 2);
    assert.strictEqual(component.sessionTypes[0].title, 'session type 0');
    assert.strictEqual(component.sessionTypes[1].title, 'session type 1');
  });

  test('cancel', async function (assert) {
    this.set('cancel', () => {
      assert.step('cancel called');
    });
    await render(
      <template>
        <NewSession @save={{(noop)}} @cancel={{this.cancel}} @sessionTypes={{(array)}} />
      </template>,
    );
    await component.cancel();
    assert.verifySteps(['cancel called']);
  });

  test('cancel on pressing Escape in title field', async function (assert) {
    this.set('cancel', () => {
      assert.step('cancel called');
    });
    await render(
      <template>
        <NewSession @save={{(noop)}} @cancel={{this.cancel}} @sessionTypes={{(array)}} />
      </template>,
    );
    await component.title.set('foo');
    await component.title.esc();
    assert.verifySteps(['cancel called']);
  });

  test('save', async function (assert) {
    const newTitle = 'foobar';
    this.set('sessionTypes', [this.sessionType, this.sessionType2]);
    this.set('save', (session) => {
      assert.step('save called');
      assert.strictEqual(session.get('title'), newTitle);
      assert.strictEqual(session.get('sessionType').get('title'), this.sessionType2.title);
    });
    await render(
      <template>
        <NewSession @save={{this.save}} @cancel={{(noop)}} @sessionTypes={{this.sessionTypes}} />
      </template>,
    );
    await component.selectSessionType(2);
    await component.title.set(newTitle);
    await component.save();
    assert.verifySteps(['save called']);
  });

  test('save on pressing enter in title field', async function (assert) {
    const newTitle = 'foobar';
    this.set('sessionTypes', [this.sessionType, this.sessionType2]);
    this.set('save', (session) => {
      assert.step('save called');
      assert.strictEqual(session.get('title'), newTitle);
      assert.strictEqual(session.get('sessionType').get('title'), this.sessionType2.title);
    });
    await render(
      <template>
        <NewSession @save={{this.save}} @cancel={{(noop)}} @sessionTypes={{this.sessionTypes}} />
      </template>,
    );
    await component.selectSessionType(2);
    await component.title.set(newTitle);
    await component.title.submit();
    assert.verifySteps(['save called']);
  });

  test('input validation fails if title is too short', async function (assert) {
    const newTitle = 'fo';
    this.set('sessionTypes', [this.sessionType, this.sessionType2]);
    this.set('save', () => {
      assert.step('save called');
    });
    await render(
      <template>
        <NewSession @save={{this.save}} @cancel={{(noop)}} @sessionTypes={{this.sessionTypes}} />
      </template>,
    );
    assert.notOk(component.hasError);
    assert.notOk(component.title.hasError);
    await component.title.set(newTitle);
    await component.title.submit();
    assert.ok(component.hasError);
    assert.ok(component.title.hasError);
    assert.verifySteps([]);
  });

  test('input validation fails if title is too long', async function (assert) {
    const newTitle = '0123456789'.repeat(21);
    this.set('sessionTypes', [this.sessionType, this.sessionType2]);
    this.set('save', () => {
      assert.step('save called');
    });
    await render(
      <template>
        <NewSession @save={{this.save}} @cancel={{(noop)}} @sessionTypes={{this.sessionTypes}} />
      </template>,
    );
    assert.notOk(component.hasError);
    assert.notOk(component.title.hasError);
    await component.title.set(newTitle);
    await component.title.submit();
    assert.ok(component.hasError);
    assert.ok(component.title.hasError);
    assert.verifySteps([]);
  });
});
