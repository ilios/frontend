import { currentRouteName, currentURL } from '@ember/test-helpers';
import { setupApplicationTest, setupAuthentication, takeScreenshot } from 'frontend/tests/helpers';
import learnerGroupPage from 'frontend/tests/pages/learner-group';
import page from 'frontend/tests/pages/learner-groups';
import { module, test } from 'qunit';

module('Acceptance | Learner Groups', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(async function () {
    this.school = await this.server.create('school');
    this.user = await setupAuthentication({
      school: this.school,
      administeredSchools: [this.school],
    });
    this.sessionType = await this.server.create('session-type', { school: this.school });
  });

  test('visiting /learnergroups', async function (assert) {
    await page.visit();
    assert.strictEqual(currentRouteName(), 'learner-groups');
  });

  test('list groups', async function (assert) {
    const u = await this.server.createList('user', 11);
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const firstLearnerGroup = await this.server.create('learner-group', {
      cohort,
      users: [u[0], u[1], u[2], u[3], u[4]],
    });
    await this.server.create('learner-group', {
      cohort,
    });
    const firstChildGroup = await this.server.create('learner-group', {
      parent: firstLearnerGroup,
      users: [u[5], u[6]],
    });
    await this.server.create('learner-group', {
      parent: firstLearnerGroup,
      users: [u[7], u[8]],
    });
    await this.server.create('learner-group', {
      parent: firstChildGroup,
      users: [u[9], u[10]],
    });
    await this.server.createList('offering', 2, {
      learnerGroups: [firstLearnerGroup],
    });

    await page.visit();
    await takeScreenshot(assert);
    assert.ok(page.list.isPresent);
    assert.strictEqual(page.headerTitle, 'Learner Groups (2)');
    assert.strictEqual(page.list.items.length, 2);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.strictEqual(page.list.items[0].users, '5');
    assert.strictEqual(page.list.items[0].children, '2');
    assert.strictEqual(page.list.items[1].title, 'learner group 1');
    assert.strictEqual(page.list.items[1].users, '0');
    assert.strictEqual(page.list.items[1].children, '0');
  });

  test('single option filters', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    await this.server.create('cohort', { programYear });
    await page.visit();
    await takeScreenshot(assert);
    assert.notOk(page.schoolFilter.hasMany);
    assert.strictEqual(page.schoolFilter.text, 'school 0');
    assert.notOk(page.programFilter.hasMany);
    assert.strictEqual(page.programFilter.text, 'program 0');
    assert.notOk(page.programYearFilter.hasMany);
    assert.strictEqual(page.programYearFilter.text, 'cohort 0');
  });

  test('filter by school', async function (assert) {
    const school = await this.server.create('school');
    const program = await this.server.create('program', { school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.create('learner-group', { cohort });

    await page.visit();

    assert.strictEqual(page.schoolFilter.schools.length, 2);
    assert.strictEqual(page.schoolFilter.schools[0].text, 'school 0');
    assert.strictEqual(page.schoolFilter.schools[1].text, 'school 1');
    assert.strictEqual(page.schoolFilter.selectedSchoolTitle, 'school 0');
    assert.notOk(currentURL().includes('school'));
    assert.strictEqual(page.programFilter.text, 'None');
    assert.strictEqual(page.programYearFilter.text, 'None');
    assert.strictEqual(page.list.items.length, 0);

    await page.schoolFilter.select(school.id);

    assert.ok(currentURL().includes(`school=${school.id}`));
    assert.strictEqual(page.programFilter.text, 'program 0');
    assert.strictEqual(page.programYearFilter.text, 'cohort 0');
    assert.strictEqual(page.list.items.length, 1);

    await page.schoolFilter.select(this.school.id);

    assert.ok(currentURL().includes(`school=${this.school.id}`));
    assert.strictEqual(page.programFilter.text, 'None');
    assert.strictEqual(page.programYearFilter.text, 'None');
    assert.strictEqual(page.list.items.length, 0);
  });

  test('filter by program', async function (assert) {
    const school = await this.server.create('school');
    const program = await this.server.create('program', { school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.createList('learner-group', 2, { cohort });
    const program2 = await this.server.create('program', { school });
    const programYear2 = await this.server.create('program-year', { program: program2 });
    const cohort2 = await this.server.create('cohort', { programYear: programYear2 });
    await this.server.createList('learner-group', 3, { cohort: cohort2 });

    await page.visit({ school: school.id });

    assert.notOk(currentURL().includes('program'));
    assert.strictEqual(page.programFilter.programs.length, 2);
    assert.strictEqual(page.programFilter.selectedProgramTitle, 'program 1');
    assert.strictEqual(page.programYearFilter.text, 'cohort 1');
    assert.strictEqual(page.list.items.length, 3);

    await page.programFilter.select(program.id);

    assert.ok(currentURL().includes(`program=${program.id}`));
    assert.strictEqual(page.programFilter.selectedProgramTitle, 'program 0');
    assert.strictEqual(page.programYearFilter.text, 'cohort 0');
    assert.strictEqual(page.list.items.length, 2);

    await page.programFilter.select(program2.id);

    assert.ok(currentURL().includes(`program=${program2.id}`));
    assert.strictEqual(page.programFilter.selectedProgramTitle, 'program 1');
    assert.strictEqual(page.programYearFilter.text, 'cohort 1');
    assert.strictEqual(page.list.items.length, 3);
  });

  test('filter by program year', async function (assert) {
    const school = await this.server.create('school');
    const program = await this.server.create('program', { school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.createList('learner-group', 2, { cohort });
    const programYear2 = await this.server.create('program-year', { program });
    const cohort2 = await this.server.create('cohort', { programYear: programYear2 });
    await this.server.createList('learner-group', 3, { cohort: cohort2 });

    await page.visit({ school: school.id, program: program.id });

    assert.notOk(currentURL().includes('programYear'));
    assert.strictEqual(page.programYearFilter.programYears.length, 2);

    assert.strictEqual(page.programYearFilter.selectedProgramYearTitle, 'cohort 1');
    assert.strictEqual(page.list.items.length, 3);

    await page.programYearFilter.select(programYear.id);

    assert.ok(currentURL().includes(`programYear=${programYear.id}`));
    assert.strictEqual(page.programYearFilter.selectedProgramYearTitle, 'cohort 0');
    assert.strictEqual(page.list.items.length, 2);

    await page.programYearFilter.select(programYear2.id);

    assert.strictEqual(page.programYearFilter.selectedProgramYearTitle, 'cohort 1');
    assert.strictEqual(page.list.items.length, 3);
  });

  test('multiple options filter', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const program2 = await this.server.create('program', { school: this.school });
    const programYear3 = await this.server.create('program-year', { program: program2 });
    const programYear2 = await this.server.create('program-year', { program });
    await this.server.create('cohort', { programYear: programYear2 });
    const cohort3 = await this.server.create('cohort', { programYear: programYear3 });
    await this.server.create('learner-group', { cohort });
    await this.server.create('learner-group', { cohort: cohort3 });
    await this.server.create('school');

    await page.visit();
    await takeScreenshot(assert);
    assert.ok(page.schoolFilter.hasMany);
    assert.strictEqual(page.schoolFilter.schools.length, 2);
    assert.strictEqual(page.schoolFilter.schools[0].text, 'school 0');
    assert.strictEqual(page.schoolFilter.schools[0].value, '1');
    assert.strictEqual(page.schoolFilter.schools[1].text, 'school 1');
    assert.strictEqual(page.schoolFilter.schools[1].value, '2');
    assert.strictEqual(page.schoolFilter.selectedSchool, '1');

    assert.ok(page.programFilter.hasMany);
    assert.strictEqual(page.programFilter.programs.length, 2);
    assert.strictEqual(page.programFilter.programs[0].text, 'program 0');
    assert.strictEqual(page.programFilter.programs[0].value, '1');
    assert.strictEqual(page.programFilter.programs[1].text, 'program 1');
    assert.strictEqual(page.programFilter.programs[1].value, '2');
    assert.strictEqual(page.programFilter.selectedProgram, '1');

    assert.ok(page.programYearFilter.hasMany);
    assert.strictEqual(page.programYearFilter.programYears.length, 2);
    assert.strictEqual(page.programYearFilter.programYears[0].text, 'cohort 1');
    assert.strictEqual(page.programYearFilter.programYears[0].value, '3');
    assert.strictEqual(page.programYearFilter.programYears[1].text, 'cohort 0');
    assert.strictEqual(page.programYearFilter.programYears[1].value, '1');
    assert.strictEqual(page.programYearFilter.selectedProgramYear, '3');

    assert.strictEqual(page.headerTitle, 'Learner Groups (0)');
    assert.notOk(page.list.isPresent);

    await page.programYearFilter.select(1);
    assert.ok(page.list.isPresent);
    assert.strictEqual(page.headerTitle, 'Learner Groups (1)');
    assert.strictEqual(page.list.items.length, 1);

    assert.strictEqual(page.list.items[0].title, 'learner group 0');

    await page.programFilter.select(2);
    assert.ok(page.list.isPresent);
    assert.notOk(page.programYearFilter.hasMany);
    assert.strictEqual(page.programYearFilter.text, 'cohort 2');
    assert.strictEqual(page.headerTitle, 'Learner Groups (1)');
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 1');
  });

  test('filters by title', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const firstLearnerGroup = await this.server.create('learner-group', {
      title: 'specialfirstlearnergroup',
      cohort,
    });
    const secondLearnerGroup = await this.server.create('learner-group', {
      title: 'specialsecondlearnergroup',
      cohort,
    });
    const regularLearnerGroup = await this.server.create('learner-group', {
      title: 'regularlearnergroup',
      cohort,
    });
    await page.visit();
    assert.strictEqual(page.headerTitle, 'Learner Groups (3)');
    assert.strictEqual(page.list.items.length, 3);
    assert.strictEqual(page.list.items[0].title, regularLearnerGroup.title);
    assert.strictEqual(page.list.items[1].title, firstLearnerGroup.title);
    assert.strictEqual(page.list.items[2].title, secondLearnerGroup.title);

    await page.changeTitleFilter('first');
    assert.strictEqual(page.headerTitle, 'Learner Groups (1)');
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, firstLearnerGroup.title);

    await page.changeTitleFilter('   first     ');
    assert.strictEqual(page.headerTitle, 'Learner Groups (1)');
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, firstLearnerGroup.title);

    await page.changeTitleFilter('second');
    assert.strictEqual(page.headerTitle, 'Learner Groups (1)');
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, secondLearnerGroup.title);

    await page.changeTitleFilter('special');
    assert.strictEqual(page.headerTitle, 'Learner Groups (2)');
    assert.strictEqual(page.list.items.length, 2);
    assert.strictEqual(page.list.items[0].title, firstLearnerGroup.title);
    assert.strictEqual(page.list.items[1].title, secondLearnerGroup.title);

    await page.changeTitleFilter('');
    assert.strictEqual(page.headerTitle, 'Learner Groups (3)');
    assert.strictEqual(page.list.items.length, 3);
    assert.strictEqual(page.list.items[0].title, regularLearnerGroup.title);
    assert.strictEqual(page.list.items[1].title, firstLearnerGroup.title);
    assert.strictEqual(page.list.items[2].title, secondLearnerGroup.title);
  });

  test('add new learnergroup', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    await this.server.create('cohort', { programYear });

    const newTitle = 'A New Test Title';
    await page.visit();
    assert.strictEqual(page.headerTitle, 'Learner Groups (0)');

    assert.notOk(page.list.isPresent);
    await page.toggleNewLearnerGroupForm();
    await takeScreenshot(assert);
    assert.ok(page.newLearnerGroupForm.single.isVisible);
    await page.newLearnerGroupForm.single.title.set(newTitle);
    assert.notOk(page.newLearnerGroupForm.single.willFill);
    await page.newLearnerGroupForm.single.save();

    assert.strictEqual(page.savedResult, `${newTitle} saved successfully`);
    assert.ok(page.list.isPresent);
    assert.strictEqual(page.headerTitle, 'Learner Groups (1)');
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, newTitle);
    assert.strictEqual(page.list.items[0].users, '0');
    assert.strictEqual(page.list.items[0].children, '0');
  });

  test('cancel adding new learnergroup', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.create('learner-group', { cohort });

    await page.visit();

    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    await page.toggleNewLearnerGroupForm();
    assert.ok(page.newLearnerGroupForm.single.isVisible);
    await page.newLearnerGroupForm.single.cancel();
    assert.notOk(page.newLearnerGroupForm.single.isVisible);

    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
  });

  test('remove learnergroup', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const parent = await this.server.create('learner-group', { cohort });
    await this.server.create('learner-group', { cohort, parent });

    await page.visit();
    assert.strictEqual(page.headerTitle, 'Learner Groups (1)');
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.strictEqual(page.list.items[0].children, '1');
    assert.ok(page.list.items[0].canBeDeleted);
    await page.list.items[0].remove();
    await takeScreenshot(assert);
    await page.list.confirmRemoval.confirm();
    assert.strictEqual(page.headerTitle, 'Learner Groups (0)');
    assert.notOk(page.list.isPresent);
  });

  test('cancel remove learnergroup', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.create('learner-group', { cohort });
    await page.visit();
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.ok(page.list.items[0].canBeDeleted);
    await page.list.items[0].remove();
    await page.list.confirmRemoval.cancel();

    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
  });

  test('confirmation of remove message', async function (assert) {
    await this.server.createList('user', 5);
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const parent = await this.server.create('learner-group', { cohort });
    await this.server.createList('learner-group', 2, { parent });
    await page.visit();
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.ok(page.list.items[0].canBeDeleted);
    await page.list.items[0].remove();
    assert.ok(page.list.items[0].hasRemoveStyle);
    assert.strictEqual(
      page.list.confirmRemoval.message,
      'Are you sure you want to delete this learner group, with 2 subgroups? This action cannot be undone. Yes Cancel',
    );
  });

  test('populated learner groups are deletable', async function (assert) {
    const u = await this.server.createList('user', 5);
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.create('learner-group', {
      cohort,
      users: [u[0], u[1], u[2]],
    });

    await page.visit();
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.ok(page.list.items[0].canBeDeleted);
  });

  test('learner groups linked to offerings or ILMs cannot be deleted', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const course = await this.server.create('course');
    const session = await this.server.create('session', { course });
    const ilm = await this.server.create('ilm-session', {
      session,
    });
    const offering = await this.server.create('offering', { session });
    await this.server.create('learner-group', {
      title: 'is linked to offering',
      cohort,
      offerings: [offering],
    });
    await this.server.create('learner-group', {
      title: 'is linked to ilm',
      cohort,
      ilmSessions: [ilm],
    });
    const parentGroup1 = await this.server.create('learner-group', {
      title: 'has sub-group linked to offering',
      cohort,
    });
    const parentGroup2 = await this.server.create('learner-group', {
      title: 'has sub-group linked to ilm',
      cohort,
    });
    await this.server.create('learner-group', {
      cohort,
      parent: parentGroup1,
      offerings: [offering],
    });
    await this.server.create('learner-group', {
      cohort,
      parent: parentGroup2,
      ilmSessions: [ilm],
    });
    await page.visit();
    await takeScreenshot(assert);
    assert.strictEqual(page.list.items.length, 4);
    assert.strictEqual(page.list.items[0].title, 'has sub-group linked to ilm');
    assert.notOk(page.list.items[0].canBeDeleted);
    assert.strictEqual(page.list.items[1].title, 'has sub-group linked to offering');
    assert.notOk(page.list.items[1].canBeDeleted);
    assert.strictEqual(page.list.items[2].title, 'is linked to ilm');
    assert.notOk(page.list.items[2].canBeDeleted);
    assert.strictEqual(page.list.items[3].title, 'is linked to offering');
    assert.notOk(page.list.items[3].canBeDeleted);
  });

  test('click title takes you to learnergroup route', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.create('learner-group', { cohort });

    await page.visit();
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    await page.list.items[0].clickTitle();
    assert.strictEqual(currentURL(), '/learnergroups/1');
  });

  test('add new learnergroup with full cohort', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.createList('user', 5, {
      cohorts: [cohort],
    });

    const newTitle = 'A New Test Title';
    await page.visit();
    assert.notOk(page.list.isPresent);
    await page.toggleNewLearnerGroupForm();
    assert.ok(page.newLearnerGroupForm.single.isVisible);
    await page.newLearnerGroupForm.single.title.set(newTitle);
    await page.newLearnerGroupForm.single.fillWithCohort();
    assert.ok(page.newLearnerGroupForm.single.willFill);
    await page.newLearnerGroupForm.single.save();

    assert.strictEqual(page.savedResult, `${newTitle} saved successfully`);
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, newTitle);
    assert.strictEqual(page.list.items[0].users, '5');
    assert.strictEqual(page.list.items[0].children, '0');
  });

  test('no add button when there is no cohort', async function (assert) {
    await page.visit();
    assert.strictEqual(currentRouteName(), 'learner-groups');
    assert.notOk(page.hasNewGroupToggle);
  });

  test('title filter escapes regex', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    await this.server.create('learner-group', { cohort });
    await this.server.create('learner-group', {
      title: 'yes\\no',
      cohort,
    });

    await page.visit();
    assert.strictEqual(page.list.items.length, 2);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.strictEqual(page.list.items[1].title, 'yes\\no');
    await page.changeTitleFilter('\\');
    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'yes\\no');
  });

  test('copy learnergroup without learners', async function (assert) {
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const parent = await this.server.create('learner-group', { cohort });
    const parent2 = await this.server.create('learner-group', {
      cohort,
      parent,
    });
    await this.server.create('learner-group', {
      cohort,
      parent,
    });
    await this.server.create('learner-group', {
      cohort,
      parent: parent2,
    });

    await page.visit();

    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.strictEqual(page.list.items[0].users, '0');
    assert.strictEqual(page.list.items[0].children, '2');
    assert.ok(page.list.items[0].canBeCopied);
    await page.list.items[0].copy();
    assert.ok(page.list.confirmCopy.canCopyWithoutLearners);
    assert.ok(page.list.confirmCopy.canCopyWithLearners);
    await takeScreenshot(assert, 'canCopyWithLearners');
    await page.list.confirmCopy.copyWithoutLearners();
    await takeScreenshot(assert, 'copyWithoutLearners');

    assert.strictEqual(page.list.items.length, 2);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.strictEqual(page.list.items[0].users, '0');
    assert.strictEqual(page.list.items[0].children, '2');
    assert.strictEqual(page.list.items[1].title, 'learner group 0 (Copy)');
    assert.strictEqual(page.list.items[1].users, '0');
    assert.strictEqual(page.list.items[1].children, '2');

    await page.list.items[0].clickTitle();
    assert.strictEqual(currentURL(), '/learnergroups/1');
    await page.visit();
    await page.list.items[1].clickTitle();
    assert.strictEqual(currentURL(), '/learnergroups/5');

    assert.strictEqual(learnerGroupPage.root.subgroups.list.items.length, 2);
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[0].title, 'learner group 1');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[0].users, '0');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[0].children, '1');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[1].title, 'learner group 2');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[1].users, '0');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[1].children, '0');
  });

  test('copy learnergroup with learners', async function (assert) {
    const u = await this.server.createList('user', 10);
    const program = await this.server.create('program', { school: this.school });
    const programYear = await this.server.create('program-year', { program });
    const cohort = await this.server.create('cohort', { programYear });
    const parent = await this.server.create('learner-group', {
      cohort,
      users: [u[0], u[1], u[2], u[3], u[4], u[5], u[6]],
    });
    const parent2 = await this.server.create('learner-group', {
      cohort,
      parent,
      users: [u[6]],
    });
    await this.server.create('learner-group', {
      cohort,
      parent,
      users: [u[3], u[4], u[5]],
    });
    await this.server.create('learner-group', {
      cohort,
      parent: parent2,
      users: [u[6]],
    });

    await page.visit();

    assert.strictEqual(page.list.items.length, 1);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.strictEqual(page.list.items[0].users, '7');
    assert.strictEqual(page.list.items[0].children, '2');
    assert.ok(page.list.items[0].canBeCopied);
    await page.list.items[0].copy();
    assert.ok(page.list.confirmCopy.canCopyWithoutLearners);
    assert.ok(page.list.confirmCopy.canCopyWithLearners);
    await takeScreenshot(assert, 'canCopyWithLearners');
    await page.list.confirmCopy.copyWithLearners();
    await takeScreenshot(assert, 'copyWithLearners');

    assert.strictEqual(page.list.items.length, 2);
    assert.strictEqual(page.list.items[0].title, 'learner group 0');
    assert.strictEqual(page.list.items[0].users, '7');
    assert.strictEqual(page.list.items[0].children, '2');
    assert.strictEqual(page.list.items[1].title, 'learner group 0 (Copy)');
    assert.strictEqual(page.list.items[1].users, '7');
    assert.strictEqual(page.list.items[1].children, '2');

    await page.list.items[0].clickTitle();
    assert.strictEqual(currentURL(), '/learnergroups/1');
    await page.visit();
    await page.list.items[1].clickTitle();
    assert.strictEqual(currentURL(), '/learnergroups/5');

    assert.strictEqual(learnerGroupPage.root.subgroups.list.items.length, 2);
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[0].title, 'learner group 1');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[0].users, '1');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[0].children, '1');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[1].title, 'learner group 2');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[1].users, '3');
    assert.strictEqual(learnerGroupPage.root.subgroups.list.items[1].children, '0');
  });
});
