import { render } from '@ember/test-helpers';
import New from 'frontend/components/courses/new';
import noop from 'frontend/helpers/noop';
import { setupRenderingTest } from 'frontend/tests/helpers';
import { setupMSW } from 'frontend/tests/msw';
import { component } from 'frontend/tests/pages/components/courses/new';
import { module, test } from 'qunit';

module('Integration | Component | courses/new', function (hooks) {
  setupRenderingTest(hooks);
  setupMSW(hooks);

  hooks.beforeEach(async function () {
    const school = await this.server.create('school');
    this.school = await this.owner.lookup('service:store').findRecord('school', school.id);
  });

  test('it renders', async function (assert) {
    const thisYear = new Date().getFullYear();
    await render(
      <template>
        <New @currentSchool={{this.school}} @save={{(noop)}} @cancel={{(noop)}} />
      </template>,
    );
    assert.strictEqual(component.years.length, 6);
    assert.strictEqual(component.years[0].text, 'Select Academic Year');
    assert.strictEqual(parseInt(component.years[1].text, 10), thisYear - 2);
    assert.strictEqual(parseInt(component.years[2].text, 10), thisYear - 1);
    assert.strictEqual(parseInt(component.years[3].text, 10), thisYear);
    assert.strictEqual(parseInt(component.years[4].text, 10), thisYear + 1);
    assert.strictEqual(parseInt(component.years[5].text, 10), thisYear + 2);
    assert.ok(component.years[0].selected);
    assert.notOk(component.years[1].selected);
    assert.notOk(component.years[2].selected);
    assert.notOk(component.years[3].selected);
    assert.notOk(component.years[4].selected);
    assert.notOk(component.years[5].selected);
  });

  test('given year is pre-selected', async function (assert) {
    const thisYear = new Date().getFullYear();
    const academicYear = await this.server.create('academic-year', { id: thisYear });
    const academicYearModel = await this.owner
      .lookup('service:store')
      .findRecord('academic-year', academicYear.id);
    this.set('year', academicYearModel);
    await render(
      <template>
        <New
          @currentSchool={{this.school}}
          @save={{(noop)}}
          @cancel={{(noop)}}
          @currentYear={{this.year}}
        />
      </template>,
    );
    assert.notOk(component.years[0].selected);
    assert.notOk(component.years[1].selected);
    assert.notOk(component.years[2].selected);
    assert.ok(component.years[3].selected);
    assert.notOk(component.years[4].selected);
    assert.notOk(component.years[5].selected);
  });

  test('given year is not pre-selected if it falls out of range', async function (assert) {
    const thisYear = new Date('1824-09-04').getFullYear();
    const academicYear = await this.server.create('academic-year', { id: thisYear });
    const academicYearModel = await this.owner
      .lookup('service:store')
      .findRecord('academic-year', academicYear.id);
    this.set('year', academicYearModel);
    await render(
      <template>
        <New
          @currentSchool={{this.school}}
          @save={{(noop)}}
          @cancel={{(noop)}}
          @currentYear={{this.year}}
        />
      </template>,
    );
    assert.ok(component.years[0].selected);
    assert.notOk(component.years[1].selected);
    assert.notOk(component.years[2].selected);
    assert.notOk(component.years[3].selected);
    assert.notOk(component.years[4].selected);
    assert.notOk(component.years[5].selected);
  });

  test('year options show range if applicable', async function (assert) {
    this.server.get('/application/config', function () {
      assert.step('API called');
      return {
        config: {
          academicYearCrossesCalendarYearBoundaries: true,
        },
      };
    });
    const thisYear = new Date().getFullYear();
    await render(
      <template>
        <New @currentSchool={{this.school}} @save={{(noop)}} @cancel={{(noop)}} />
      </template>,
    );
    assert.strictEqual(component.years[1].text, `${thisYear - 2} - ${thisYear - 1}`);
    assert.strictEqual(component.years[2].text, `${thisYear - 1} - ${thisYear}`);
    assert.strictEqual(component.years[3].text, `${thisYear} - ${thisYear + 1}`);
    assert.strictEqual(component.years[4].text, `${thisYear + 1} - ${thisYear + 2}`);
    assert.strictEqual(component.years[5].text, `${thisYear + 2} - ${thisYear + 3}`);
    assert.verifySteps(['API called']);
  });

  test('cancel', async function (assert) {
    this.set('cancel', () => {
      assert.step('cancel called');
    });
    await render(
      <template>
        <New @currentSchool={{this.school}} @save={{(noop)}} @cancel={{this.cancel}} />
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
        <New @currentSchool={{this.school}} @save={{(noop)}} @cancel={{this.cancel}} />
      </template>,
    );
    await component.title('test course');
    await component.cancelOnEscape();
    assert.verifySteps(['cancel called']);
  });

  test('save', async function (assert) {
    const thisYear = new Date().getFullYear();
    const academicYear = await this.server.create('academic-year', { id: thisYear });
    const academicYearModel = await this.owner
      .lookup('service:store')
      .findRecord('academic-year', academicYear.id);
    this.set('year', academicYearModel);
    this.set('save', async (course) => {
      assert.step('save called');
      assert.strictEqual(course.title, 'test course');
      assert.strictEqual(course.year, parseInt(academicYear.id, 10));
      assert.strictEqual(parseInt(course.level, 10), 1);
      const school = await course.school;
      assert.strictEqual(school.id, this.school.id);
    });
    await render(
      <template>
        <New
          @currentSchool={{this.school}}
          @save={{this.save}}
          @cancel={{(noop)}}
          @currentYear={{this.year}}
        />
      </template>,
    );
    await component.title('test course');
    await component.save();
    assert.verifySteps(['save called']);
  });

  test('save on pressing enter in title field', async function (assert) {
    const thisYear = new Date().getFullYear();
    const academicYear = await this.server.create('academic-year', { id: thisYear });
    const academicYearModel = await this.owner
      .lookup('service:store')
      .findRecord('academic-year', academicYear.id);
    this.set('year', academicYearModel);
    this.set('save', async (course) => {
      assert.step('save called');
      assert.strictEqual(course.title, 'test course');
      assert.strictEqual(course.year, parseInt(academicYear.id, 10));
      assert.strictEqual(parseInt(course.level, 10), 1);
      const school = await course.school;
      assert.strictEqual(school.id, this.school.id);
    });
    await render(
      <template>
        <New
          @currentSchool={{this.school}}
          @save={{this.save}}
          @cancel={{(noop)}}
          @currentYear={{this.year}}
        />
      </template>,
    );
    await component.title('test course');
    await component.submitOnEnter();
    assert.verifySteps(['save called']);
  });

  test('input validation fails if title is too short', async function (assert) {
    const thisYear = new Date().getFullYear();
    const academicYear = await this.server.create('academic-year', { id: thisYear });
    const academicYearModel = await this.owner
      .lookup('service:store')
      .findRecord('academic-year', academicYear.id);
    this.set('year', academicYearModel);
    this.set('save', () => {
      assert.step('save called');
    });
    await render(
      <template>
        <New
          @currentSchool={{this.school}}
          @save={{this.save}}
          @cancel={{(noop)}}
          @currentYear={{this.year}}
        />
      </template>,
    );
    assert.notOk(component.titleHasValidationError);
    await component.title('fo');
    await component.save();
    assert.ok(component.titleHasValidationError);
    assert.verifySteps([]);
  });

  test('input validation fails if title is too long', async function (assert) {
    const thisYear = new Date().getFullYear();
    const academicYear = await this.server.create('academic-year', { id: thisYear });
    const academicYearModel = await this.owner
      .lookup('service:store')
      .findRecord('academic-year', academicYear.id);
    this.set('year', academicYearModel);
    this.set('save', () => {
      assert.step('save called');
    });
    await render(
      <template>
        <New
          @currentSchool={{this.school}}
          @save={{this.save}}
          @cancel={{(noop)}}
          @currentYear={{this.year}}
        />
      </template>,
    );
    assert.notOk(component.titleHasValidationError);
    await component.title('0123456789'.repeat(21));
    await component.save();
    assert.ok(component.titleHasValidationError);
    assert.verifySteps([]);
  });
});
