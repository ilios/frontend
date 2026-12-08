import { currentURL } from '@ember/test-helpers';
import { setupApplicationTest, setupAuthentication, takeScreenshot } from 'frontend/tests/helpers';
import page from 'frontend/tests/pages/course';
import { module, test } from 'qunit';

module('Acceptance | Course - Objective List', function (hooks) {
  setupApplicationTest(hooks);
  hooks.beforeEach(async function () {
    this.school = await this.server.create('school');
    this.user = await setupAuthentication({ administeredSchools: [this.school] });
    await this.server.create('academic-year', { id: 2013 });
  });
  test('list objectives', async function (assert) {
    await this.server.create('school-config', {
      school: this.school,
      name: 'showMeSH',
      value: 'true',
    });
    const competencies = await this.server.createList('competency', 2, {
      school: this.school,
    });
    const meshDescriptors = await this.server.createList('mesh-descriptor', 3);
    const vocabulary = await this.server.create('vocabulary', {
      school: this.school,
    });
    const programYearObjectiveWithCompetency = await this.server.create('program-year-objective', {
      competency: competencies[0],
    });
    const programYearObjectiveWithoutCompetency =
      await this.server.create('program-year-objective');
    const term1 = await this.server.create('term', { vocabulary, active: true });
    const term2 = await this.server.create('term', { vocabulary });
    const course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });
    await this.server.create('course-objective', {
      course,
      programYearObjectives: [programYearObjectiveWithCompetency],
      meshDescriptors: [meshDescriptors[0]],
      terms: [term1],
    });
    await this.server.create('course-objective', {
      course,
      programYearObjectives: [programYearObjectiveWithoutCompetency],
      meshDescriptors: [meshDescriptors[0], meshDescriptors[1]],
      terms: [term2],
    });

    await this.server.createList('course-objective', 11, { course });

    await page.visit({
      courseId: course.id,
      details: true,
      courseObjectiveDetails: true,
    });
    await takeScreenshot(assert);
    assert.strictEqual(page.details.objectives.objectiveList.objectives.length, 13);

    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].description.text,
      'course objective 0',
    );
    assert.strictEqual(page.details.objectives.objectiveList.objectives[0].parents.list.length, 1);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].parents.list[0].text,
      'program-year objective 0',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].meshDescriptors.list.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].meshDescriptors.list[0].title,
      'descriptor 0',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list[0].title,
      'Vocabulary 1 (school 0)',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list[0].terms.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list[0].terms[0].name,
      'term 0',
    );

    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].description.text,
      'course objective 1',
    );
    assert.strictEqual(page.details.objectives.objectiveList.objectives[1].parents.list.length, 1);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].parents.list[0].text,
      'program-year objective 1',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].meshDescriptors.list.length,
      2,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].meshDescriptors.list[0].title,
      'descriptor 0',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].meshDescriptors.list[1].title,
      'descriptor 1',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list[0].title,
      'Vocabulary 1 (school 0)',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list[0].terms.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list[0].terms[0].name,
      'term 1 (inactive)',
    );

    for (let i = 2; i <= 12; i++) {
      assert.strictEqual(
        page.details.objectives.objectiveList.objectives[i].description.text,
        `course objective ${i}`,
      );
      assert.ok(page.details.objectives.objectiveList.objectives[i].parents.empty);
      assert.ok(page.details.objectives.objectiveList.objectives[i].meshDescriptors.empty);
    }
  });

  test('list objectives without MeSH UI', async function (assert) {
    await this.server.create('school-config', {
      school: this.school,
      name: 'showMeSH',
      value: 'false',
    });
    const competencies = await this.server.createList('competency', 2, {
      school: this.school,
    });
    const vocabulary = await this.server.create('vocabulary', {
      school: this.school,
    });
    const programYearObjectiveWithCompetency = await this.server.create('program-year-objective', {
      competency: competencies[0],
    });
    const programYearObjectiveWithoutCompetency =
      await this.server.create('program-year-objective');
    const term1 = await this.server.create('term', { vocabulary, active: true });
    const term2 = await this.server.create('term', { vocabulary });
    const course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });
    await this.server.create('course-objective', {
      course,
      programYearObjectives: [programYearObjectiveWithCompetency],
      terms: [term1],
    });
    await this.server.create('course-objective', {
      course,
      programYearObjectives: [programYearObjectiveWithoutCompetency],
      terms: [term2],
    });

    await this.server.createList('course-objective', 11, { course });

    await page.visit({
      courseId: course.id,
      details: true,
      courseObjectiveDetails: true,
    });
    await takeScreenshot(assert);
    assert.strictEqual(page.details.objectives.objectiveList.objectives.length, 13);

    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].description.text,
      'course objective 0',
    );
    assert.strictEqual(page.details.objectives.objectiveList.objectives[0].parents.list.length, 1);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].parents.list[0].text,
      'program-year objective 0',
    );
    assert.notOk(page.details.objectives.objectiveList.objectives[0].meshDescriptors.isVisible);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list[0].title,
      'Vocabulary 1 (school 0)',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list[0].terms.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].selectedTerms.list[0].terms[0].name,
      'term 0',
    );

    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].description.text,
      'course objective 1',
    );
    assert.strictEqual(page.details.objectives.objectiveList.objectives[1].parents.list.length, 1);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].parents.list[0].text,
      'program-year objective 1',
    );
    assert.notOk(page.details.objectives.objectiveList.objectives[1].meshDescriptors.isVisible);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list[0].title,
      'Vocabulary 1 (school 0)',
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list[0].terms.length,
      1,
    );
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[1].selectedTerms.list[0].terms[0].name,
      'term 1 (inactive)',
    );

    for (let i = 2; i <= 12; i++) {
      assert.strictEqual(
        page.details.objectives.objectiveList.objectives[i].description.text,
        `course objective ${i}`,
      );
      assert.ok(page.details.objectives.objectiveList.objectives[i].parents.empty);
      assert.notOk(page.details.objectives.objectiveList.objectives[i].meshDescriptors.isVisible);
    }
  });

  test('long objective', async function (assert) {
    const longTitle =
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam placerat tempor neque ut egestas. In cursus dignissim erat, sed porttitor mauris tincidunt at. Nunc et tortor in purus facilisis molestie. Phasellus in ligula nisi. Nam nec mi in urna mollis pharetra. Suspendisse in nibh ex. Curabitur maximus diam in condimentum pulvinar. Phasellus sit amet metus interdum, molestie turpis vel, bibendum eros. In fermentum elit in odio cursus cursus. Nullam ipsum ipsum, fringilla a efficitur non, vehicula vitae enim. Duis ultrices vitae neque in pulvinar. Nulla molestie vitae quam eu faucibus. Vestibulum tempor, tellus in dapibus sagittis, velit purus maximus lectus, quis ullamcorper sem neque quis sem. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos. Sed commodo risus sed tellus imperdiet, ac suscipit justo scelerisque. Quisque sit amet nulla efficitur, sollicitudin sem in, venenatis mi. Quisque sit amet neque varius, interdum quam id, condimentum ipsum. Quisque tincidunt efficitur diam ut feugiat. Duis vehicula mauris elit, vel vehicula eros commodo rhoncus. Phasellus ac eros vel turpis egestas aliquet. Nam id dolor rutrum, imperdiet purus ac, faucibus nisi. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia Curae; Nam aliquam leo eget quam varius ultricies. Suspendisse pellentesque varius mi eu luctus. Integer lacinia ornare magna, in egestas quam molestie non.';
    const course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });
    await this.server.create('course-objective', { course, title: longTitle });
    await page.visit({
      courseId: course.id,
      details: true,
      courseObjectiveDetails: true,
    });
    assert.strictEqual(page.details.objectives.objectiveList.objectives.length, 1);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].description.text,
      longTitle,
    );
    await takeScreenshot(assert);
    await page.details.objectives.objectiveList.objectives[0].description.openEditor();
    assert.strictEqual(
      await page.details.objectives.objectiveList.objectives[0].description.editorContents(),
      `<p>${longTitle}</p>`,
    );
  });

  test('edit objective title', async function (assert) {
    const newDescription = 'test new title';
    const course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });
    await this.server.create('course-objective', { course });
    await page.visit({
      courseId: course.id,
      details: true,
      courseObjectiveDetails: true,
    });
    assert.strictEqual(page.details.objectives.objectiveList.objectives.length, 1);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].description.text,
      'course objective 0',
    );
    await page.details.objectives.objectiveList.objectives[0].description.openEditor();
    await takeScreenshot(assert);
    await page.details.objectives.objectiveList.objectives[0].description.edit(newDescription);
    await page.details.objectives.objectiveList.objectives[0].description.save();
    assert.strictEqual(page.details.objectives.objectiveList.objectives.length, 1);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].description.text,
      newDescription,
    );
  });

  test('empty objective title can not be saved', async function (assert) {
    const course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });
    await this.server.create('course-objective', { course });
    await page.visit({
      courseId: course.id,
      details: true,
      courseObjectiveDetails: true,
    });
    assert.strictEqual(page.details.objectives.objectiveList.objectives.length, 1);
    assert.notOk(page.details.objectives.objectiveList.objectives[0].description.hasError);
    await page.details.objectives.objectiveList.objectives[0].description.openEditor();
    await page.details.objectives.objectiveList.objectives[0].description.edit(
      '<p>&nbsp;</p><div></div><span>  </span>',
    );
    await page.details.objectives.objectiveList.objectives[0].description.save();
    assert.ok(page.details.objectives.objectiveList.objectives[0].description.hasError);
    assert.strictEqual(
      page.details.objectives.objectiveList.objectives[0].description.error,
      'Description is too short (minimum is 3 characters)',
    );
  });

  test('toggle between collapsed and expanded view modes', async function (assert) {
    const course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });
    await this.server.create('course-objective', { course });
    await page.visit({ courseId: course.id, details: true });

    assert.notOk(currentURL().includes('courseObjectiveDetails=true'));
    assert.ok(page.details.collapsedObjectives.isVisible);
    assert.notOk(page.details.objectives.isVisible);

    await page.details.collapsedObjectives.expand();

    assert.ok(currentURL().includes('courseObjectiveDetails=true'));
    assert.notOk(page.details.collapsedObjectives.isVisible);
    assert.ok(page.details.objectives.isVisible);

    await page.details.objectives.collapse();

    assert.notOk(currentURL().includes('courseObjectiveDetails=true'));
    assert.ok(page.details.collapsedObjectives.isVisible);
    assert.notOk(page.details.objectives.isVisible);
  });
});
