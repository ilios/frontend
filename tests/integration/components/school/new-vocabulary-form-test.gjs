import { render } from '@ember/test-helpers';
import a11yAudit from 'ember-a11y-testing/test-support/audit';
import NewVocabularyForm from 'frontend/components/school/new-vocabulary-form';
import noop from 'frontend/helpers/noop';
import { setupRenderingTest } from 'frontend/tests/helpers';
import { setupMSW } from 'frontend/tests/msw';
import { component } from 'frontend/tests/pages/components/school/new-vocabulary-form';
import { module, test } from 'qunit';

module('Integration | Component | school/new-vocabulary-form', function (hooks) {
  setupRenderingTest(hooks);
  setupMSW(hooks);

  hooks.beforeEach(async function () {
    const school = await this.server.create('school');
    await this.server.create('vocabulary', { school, title: 'Vocab A' });
    this.schoolModel = await this.owner.lookup('service:store').findRecord('school', school.id);
  });

  test('it renders', async function (assert) {
    this.set('school', this.schoolModel);
    await render(
      <template><NewVocabularyForm @school={{this.school}} @close={{(noop)}} /></template>,
    );
    await a11yAudit(this.element);
    assert.ok(true, 'no a11y errors found!');
    assert.strictEqual(component.title.label, 'Title:');
    assert.strictEqual(component.title.value, '');
    assert.strictEqual(component.submit.text, 'Done');
    assert.strictEqual(component.cancel.text, 'Cancel');
  });

  test('validation fails if title is blank', async function (assert) {
    this.set('school', this.schoolModel);
    await render(
      <template><NewVocabularyForm @school={{this.school}} @close={{(noop)}} /></template>,
    );
    assert.notOk(component.title.hasError);
    await component.title.set('');
    await component.submit.click();
    assert.ok(component.title.hasError);
  });

  test('validation fails if title is too long', async function (assert) {
    this.set('school', this.schoolModel);
    await render(
      <template><NewVocabularyForm @school={{this.school}} @close={{(noop)}} /></template>,
    );
    assert.notOk(component.title.hasError);
    await component.title.set('0123456789'.repeat(21));
    await component.submit.click();
    assert.ok(component.title.hasError);
  });

  test('validation fails if title is not unique', async function (assert) {
    this.set('school', this.schoolModel);
    const vocabularies = await this.schoolModel.vocabularies;
    await render(
      <template><NewVocabularyForm @school={{this.school}} @close={{(noop)}} /></template>,
    );
    assert.notOk(component.title.hasError);
    assert.strictEqual(vocabularies[0].title, 'Vocab A');
    await component.title.set(vocabularies[0].title);
    await component.submit.click();
    assert.ok(component.title.hasError);
  });

  test('close', async function (assert) {
    this.set('school', this.schoolModel);
    this.set('close', () => {
      assert.step('close called');
    });
    await render(
      <template><NewVocabularyForm @school={{this.school}} @close={{this.close}} /></template>,
    );
    await component.cancel.click();
    assert.verifySteps(['close called']);
  });

  test('pressing Escape in title input field closes form', async function (assert) {
    this.set('school', this.schoolModel);
    this.set('close', () => {
      assert.step('close called');
    });
    await render(
      <template><NewVocabularyForm @school={{this.school}} @close={{this.close}} /></template>,
    );
    await component.title.focus();
    await component.title.cancel();
    assert.verifySteps(['close called']);
  });

  test('save', async function (assert) {
    const newTitle = 'New Vocabulary';
    this.set('school', this.schoolModel);
    this.set('save', async (title, school, active) => {
      assert.step('save called');
      assert.strictEqual(title, newTitle);
      assert.strictEqual(parseInt(school.id, 10), 1);
      assert.true(active);
    });
    await render(
      <template>
        <NewVocabularyForm @school={{this.school}} @close={{(noop)}} @save={{this.save}} />
      </template>,
    );
    await component.title.set(newTitle);
    await component.submit.click();
    assert.verifySteps(['save called']);
  });

  test('pressing Enter in title input field saves form', async function (assert) {
    const newTitle = 'New Vocabulary';
    this.set('school', this.schoolModel);
    this.set('save', async (title, school, active) => {
      assert.step('save called');
      assert.strictEqual(title, newTitle);
      assert.strictEqual(parseInt(school.id, 10), 1);
      assert.true(active);
    });
    await render(
      <template>
        <NewVocabularyForm @school={{this.school}} @close={{(noop)}} @save={{this.save}} />
      </template>,
    );
    await component.title.set(newTitle);
    await component.title.submit();
    assert.verifySteps(['save called']);
  });
});
