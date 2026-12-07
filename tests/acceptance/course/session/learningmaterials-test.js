import { currentRouteName } from '@ember/test-helpers';
import { setupApplicationTest, setupAuthentication, takeScreenshot } from 'frontend/tests/helpers';
import page from 'frontend/tests/pages/session';
import { DateTime } from 'luxon';
import { module, test } from 'qunit';

const today = DateTime.fromObject({ hour: 8 });

module('Acceptance | Session - Learning Materials', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(async function () {
    this.intl = this.owner.lookup('service:intl');
    this.school = await this.server.create('school');
    this.user = await setupAuthentication({
      school: this.school,
      administeredSchools: [this.school],
    });
    this.user2 = await this.server.create('user', { displayName: 'Clem Chowder' });
    await this.server.create('academic-year');

    const statuses = await this.server.createList('learningMaterialStatus', 5);
    const roles = await this.server.createList('learningMaterialUserRole', 3);
    const descriptors = await this.server.createList('mesh-descriptor', 6);

    this.material1 = await this.server.create('learning-material', {
      originalAuthor: 'Jennifer Johnson',
      owningUser: this.user,
      status: statuses[0],
      userRole: roles[0],
      copyrightPermission: true,
      markedAccessible: false,
      filename: 'something.pdf',
      absoluteFileUri: 'http://somethingsomething.com/something.pdf',
      uploadDate: DateTime.fromObject({ year: 2015, month: 2, day: 12, hour: 8 }).toISO(),
    });
    const material2 = await this.server.create('learning-material', {
      originalAuthor: 'Jennifer Johnson',
      owningUser: this.user2,
      status: statuses[0],
      userRole: roles[0],
      copyrightPermission: false,
      copyrightRationale: 'reason is thus',
      markedAccessible: true,
      filename: 'filename',
      title: 'http://example.com/subdir1/subdir2/long_file_name.pdf',
      absoluteFileUri: 'http://example.com/subdir1/subdir2/long_file_name.pdf',
      uploadDate: DateTime.fromObject({ year: 2011, month: 3, day: 14, hour: 8 }).toISO(),
    });
    const material3 = await this.server.create('learning-material', {
      originalAuthor: 'Hunter Pence',
      owningUser: this.user,
      status: statuses[0],
      userRole: roles[0],
      link: 'www.example.com',
      uploadDate: today.toISO(),
    });
    const material4 = await this.server.create('learning-material', {
      originalAuthor: 'Willie Mays',
      owningUser: this.user,
      status: statuses[0],
      userRole: roles[0],
      citation: 'a citation',
      uploadDate: DateTime.fromObject({ year: 2016, month: 12, day: 12, hour: 8 }).toISO(),
    });
    await this.server.create('learningMaterial', {
      originalAuthor: 'Marty McFly',
      owningUser: this.user,
      status: statuses[0],
      userRole: roles[0],
      filename: 'letter.txt',
      title: 'Letter to Doc Brown',
      absoluteFileUri: 'http://bttf.com/letter.txt',
      copyrightPermission: true,
      uploadDate: DateTime.fromObject({ year: 2016, month: 3, day: 3, hour: 8 }).toISO(),
    });

    this.course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });

    this.sessionType = await this.server.create('session-type', { school: this.school });
    this.session = await this.server.create('session', {
      course: this.course,
      sessionType: this.sessionType,
    });

    await this.server.create('session-learning-material', {
      learningMaterial: this.material1,
      session: this.session,
      required: false,
      meshDescriptors: [descriptors[1], descriptors[2]],
      position: 0,
    });
    await this.server.create('session-learning-material', {
      learningMaterial: material2,
      session: this.session,
      required: false,
      position: 1,
    });
    await this.server.create('session-learning-material', {
      learningMaterial: material3,
      session: this.session,
      publicNotes: false,
      position: 2,
    });
    await this.server.create('session-learning-material', {
      learningMaterial: material4,
      session: this.session,
      position: 3,
      notes: 'test notes',
    });
  });

  test.each('list learning materials', [true, false], async function (assert, flagExists) {
    if (flagExists) {
      await this.server.create('school-config', {
        school: this.school,
        name: 'showMeSH',
        value: 'true',
      });
    }
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    await takeScreenshot(assert);
    assert.strictEqual(currentRouteName(), 'session.index');

    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);

    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].title,
      'learning material 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.notOk(page.details.learningMaterials.materials.items[0].userNameInfo.hasAdditionalInfo);
    assert.strictEqual(page.details.learningMaterials.materials.items[0].required.text, 'No');
    assert.strictEqual(page.details.learningMaterials.materials.items[0].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[0].isNotePublic);
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].mesh.text,
      'descriptor 1 descriptor 2',
    );
    assert.strictEqual(page.details.learningMaterials.materials.items[0].status.text, 'status 0');

    assert.strictEqual(
      page.details.learningMaterials.materials.items[1].title,
      'http://example.com/subdir1/subdir2/long_file_name.pdf',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[1].userNameInfo.fullName,
      'Clem Chowder',
    );
    assert.ok(page.details.learningMaterials.materials.items[1].userNameInfo.hasAdditionalInfo);
    assert.notOk(page.details.learningMaterials.materials.items[1].userNameInfo.isTooltipVisible);
    await page.details.learningMaterials.materials.items[1].userNameInfo.expandTooltip();
    assert.strictEqual(
      page.details.learningMaterials.materials.items[1].userNameInfo.tooltipContents,
      'Campus name of record: 1 guy M, Mc1son',
    );
    await page.details.learningMaterials.materials.items[1].userNameInfo.closeTooltip();
    assert.notOk(page.details.learningMaterials.materials.items[1].userNameInfo.isTooltipVisible);
    assert.strictEqual(page.details.learningMaterials.materials.items[1].required.text, 'No');
    assert.strictEqual(page.details.learningMaterials.materials.items[1].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[1].isNotePublic);
    assert.strictEqual(page.details.learningMaterials.materials.items[1].mesh.text, 'None');
    assert.strictEqual(page.details.learningMaterials.materials.items[1].status.text, 'status 0');

    assert.strictEqual(
      page.details.learningMaterials.materials.items[2].title,
      'learning material 2',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[2].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.notOk(page.details.learningMaterials.materials.items[2].userNameInfo.hasAdditionalInfo);
    assert.strictEqual(page.details.learningMaterials.materials.items[2].required.text, 'Yes');
    assert.strictEqual(page.details.learningMaterials.materials.items[2].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[2].isNotePublic);
    assert.strictEqual(page.details.learningMaterials.materials.items[2].mesh.text, 'None');
    assert.strictEqual(page.details.learningMaterials.materials.items[2].status.text, 'status 0');

    assert.strictEqual(
      page.details.learningMaterials.materials.items[3].title,
      'learning material 3',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[3].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.notOk(page.details.learningMaterials.materials.items[3].userNameInfo.hasAdditionalInfo);
    assert.strictEqual(page.details.learningMaterials.materials.items[3].required.text, 'Yes');
    assert.strictEqual(page.details.learningMaterials.materials.items[3].notes.text, 'Yes');
    assert.ok(page.details.learningMaterials.materials.items[3].isNotePublic);
    assert.strictEqual(page.details.learningMaterials.materials.items[3].mesh.text, 'None');
    assert.strictEqual(page.details.learningMaterials.materials.items[3].status.text, 'status 0');
  });

  test('list learning materials without MeSH UI', async function (assert) {
    await this.server.create('school-config', {
      school: this.school,
      name: 'showMeSH',
      value: 'false',
    });
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    await takeScreenshot(assert);
    assert.strictEqual(currentRouteName(), 'session.index');

    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);

    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].title,
      'learning material 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.notOk(page.details.learningMaterials.materials.items[0].userNameInfo.hasAdditionalInfo);
    assert.strictEqual(page.details.learningMaterials.materials.items[0].required.text, 'No');
    assert.strictEqual(page.details.learningMaterials.materials.items[0].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[0].isNotePublic);
    assert.notOk(page.details.learningMaterials.materials.items[0].mesh.isVisible);
    assert.strictEqual(page.details.learningMaterials.materials.items[0].status.text, 'status 0');

    assert.strictEqual(
      page.details.learningMaterials.materials.items[1].title,
      'http://example.com/subdir1/subdir2/long_file_name.pdf',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[1].userNameInfo.fullName,
      'Clem Chowder',
    );
    assert.ok(page.details.learningMaterials.materials.items[1].userNameInfo.hasAdditionalInfo);
    assert.notOk(page.details.learningMaterials.materials.items[1].userNameInfo.isTooltipVisible);
    await page.details.learningMaterials.materials.items[1].userNameInfo.expandTooltip();
    assert.strictEqual(
      page.details.learningMaterials.materials.items[1].userNameInfo.tooltipContents,
      'Campus name of record: 1 guy M, Mc1son',
    );
    await page.details.learningMaterials.materials.items[1].userNameInfo.closeTooltip();
    assert.notOk(page.details.learningMaterials.materials.items[1].userNameInfo.isTooltipVisible);
    assert.strictEqual(page.details.learningMaterials.materials.items[1].required.text, 'No');
    assert.strictEqual(page.details.learningMaterials.materials.items[1].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[1].isNotePublic);
    assert.notOk(page.details.learningMaterials.materials.items[1].mesh.isVisible);
    assert.strictEqual(page.details.learningMaterials.materials.items[1].status.text, 'status 0');

    assert.strictEqual(
      page.details.learningMaterials.materials.items[2].title,
      'learning material 2',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[2].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.notOk(page.details.learningMaterials.materials.items[2].userNameInfo.hasAdditionalInfo);
    assert.strictEqual(page.details.learningMaterials.materials.items[2].required.text, 'Yes');
    assert.strictEqual(page.details.learningMaterials.materials.items[2].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[2].isNotePublic);
    assert.notOk(page.details.learningMaterials.materials.items[2].mesh.isVisible);
    assert.strictEqual(page.details.learningMaterials.materials.items[2].status.text, 'status 0');

    assert.strictEqual(
      page.details.learningMaterials.materials.items[3].title,
      'learning material 3',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[3].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.notOk(page.details.learningMaterials.materials.items[3].userNameInfo.hasAdditionalInfo);
    assert.strictEqual(page.details.learningMaterials.materials.items[3].required.text, 'Yes');
    assert.strictEqual(page.details.learningMaterials.materials.items[3].notes.text, 'Yes');
    assert.ok(page.details.learningMaterials.materials.items[3].isNotePublic);
    assert.notOk(page.details.learningMaterials.materials.items[3].mesh.isVisible);
    assert.strictEqual(page.details.learningMaterials.materials.items[3].status.text, 'status 0');
  });

  test('create new link learning material', async function (assert) {
    const testTitle = 'testsome title';
    const testAuthor = 'testsome author';
    const testDescription = 'testsome description';
    const testUrl = 'http://www.ucsf.edu/';

    let lms = await this.server.db.learningMaterial.all();
    assert.strictEqual(lms.length, 5);
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    assert.ok(page.details.learningMaterials.search.isVisible);
    await page.details.learningMaterials.createNew();
    await page.details.learningMaterials.pickNew('Web Link');
    assert.notOk(
      page.details.learningMaterials.search.isVisible,
      'search box is hidden while new group are being added',
    );

    await page.details.learningMaterials.newLearningMaterial.displayName.set(testTitle);
    assert.strictEqual(
      page.details.learningMaterials.newLearningMaterial.owningUser.userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    await page.details.learningMaterials.newLearningMaterial.author.set(testAuthor);
    await page.details.learningMaterials.newLearningMaterial.url.set(testUrl);
    await page.details.learningMaterials.newLearningMaterial.status.select('2');
    await page.details.learningMaterials.newLearningMaterial.role.select('2');
    await page.details.learningMaterials.newLearningMaterial.description(testDescription);
    await page.details.learningMaterials.newLearningMaterial.save();

    lms = await this.server.db.learningMaterial.all();
    assert.strictEqual(lms.length, 6);
    assert.strictEqual(lms[5].link, testUrl);
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 5);
    assert.strictEqual(page.details.learningMaterials.materials.items[4].title, testTitle);
  });

  test('create new citation learning material', async function (assert) {
    const testTitle = 'testsome title';
    const testAuthor = 'testsome author';
    const testDescription = 'testsome description';
    const testCitation = 'testsome citation';

    let lms = await this.server.db.learningMaterial.all();
    assert.strictEqual(lms.length, 5);
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    assert.ok(page.details.learningMaterials.search.isVisible);
    await page.details.learningMaterials.createNew();
    await page.details.learningMaterials.pickNew('Citation');
    assert.notOk(
      page.details.learningMaterials.search.isVisible,
      'search box is hidden while new group are being added',
    );

    await page.details.learningMaterials.newLearningMaterial.displayName.set(testTitle);
    assert.strictEqual(
      page.details.learningMaterials.newLearningMaterial.owningUser.userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    await page.details.learningMaterials.newLearningMaterial.author.set(testAuthor);
    await page.details.learningMaterials.newLearningMaterial.citation.set(testCitation);
    await page.details.learningMaterials.newLearningMaterial.status.select('2');
    await page.details.learningMaterials.newLearningMaterial.role.select('2');
    await page.details.learningMaterials.newLearningMaterial.description(testDescription);
    await page.details.learningMaterials.newLearningMaterial.save();

    lms = await this.server.db.learningMaterial.all();
    assert.strictEqual(lms.length, 6);
    assert.strictEqual(lms[5].citation, testCitation);
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 5);
    assert.strictEqual(page.details.learningMaterials.materials.items[4].title, testTitle);
  });

  test('can only add one learning-material at a time', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    assert.ok(page.details.learningMaterials.canCreateNew);
    assert.notOk(page.details.learningMaterials.canCollapse);
    await page.details.learningMaterials.createNew();
    await page.details.learningMaterials.pickNew('File');
    assert.notOk(page.details.learningMaterials.canCreateNew);
    assert.ok(page.details.learningMaterials.canCollapse);
  });

  test('cancel new learning material', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    assert.ok(page.details.learningMaterials.search.isVisible);
    await page.details.learningMaterials.createNew();
    await page.details.learningMaterials.pickNew('Citation');
    await page.details.learningMaterials.newLearningMaterial.cancel();

    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
  });

  test('view copyright file learning material details', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[0].details();

    await takeScreenshot(assert);

    assert.strictEqual(page.details.learningMaterials.manager.name.value, 'learning material 0');
    assert.strictEqual(page.details.learningMaterials.manager.author, 'Jennifer Johnson');
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>0 lm description</p>',
    );
    assert.ok(page.details.learningMaterials.manager.hasFile);
    assert.ok(page.details.learningMaterials.manager.hasCopyrightPermission);
    assert.strictEqual(page.details.learningMaterials.manager.copyrightPermission, 'Yes');
    assert.notOk(page.details.learningMaterials.manager.hasCopyrightRationale);
    assert.notOk(page.details.learningMaterials.manager.hasLink);
    assert.notOk(page.details.learningMaterials.manager.hasCitation);
  });

  test('view rationale file learning material details', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[1].details();

    await takeScreenshot(assert);

    assert.strictEqual(
      page.details.learningMaterials.manager.name.value,
      'http://example.com/subdir1/subdir2/long_file_name.pdf',
    );
    assert.strictEqual(page.details.learningMaterials.manager.author, 'Jennifer Johnson');
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>1 lm description</p>',
    );
    assert.ok(page.details.learningMaterials.manager.hasFile);
    assert.notOk(page.details.learningMaterials.manager.hasCopyrightPermission);
    assert.ok(page.details.learningMaterials.manager.hasCopyrightRationale);
    assert.strictEqual(page.details.learningMaterials.manager.copyrightRationale, 'reason is thus');
    assert.notOk(page.details.learningMaterials.manager.hasLink);
    assert.notOk(page.details.learningMaterials.manager.hasCitation);
  });

  test('view accessibility file learning material details', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(
      page.details.learningMaterials.materials.items.length,
      4,
      'course lm count correct',
    );
    await page.details.learningMaterials.materials.items[0].details();

    await takeScreenshot(assert);

    assert.strictEqual(
      page.details.learningMaterials.manager.name.value,
      'learning material 0',
      'lm name correct',
    );

    assert.strictEqual(
      page.details.learningMaterials.manager.author,
      'Jennifer Johnson',
      'lm author correct',
    );
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>0 lm description</p>',
      'lm description is correct',
    );
    assert.ok(page.details.learningMaterials.manager.hasFile, 'lm has a file');
    assert.ok(
      page.details.learningMaterials.manager.hasMarkedAccessibleToggle,
      'lm has an a11y toggle',
    );
    assert.notOk(
      page.details.learningMaterials.manager.markedAccessibleToggleYes,
      'lm a11y toggle is not set to yes',
    );
    assert.ok(
      page.details.learningMaterials.manager.markedAccessibleToggleNo,
      'lm a11y toggle is set to no',
    );
    assert.notOk(page.details.learningMaterials.manager.hasLink, 'lm does not have link');
    assert.notOk(page.details.learningMaterials.manager.hasCitation, 'lm does not have citation');

    await page.details.learningMaterials.manager.cancel();
    await page.details.learningMaterials.materials.items[1].details();

    assert.strictEqual(
      page.details.learningMaterials.manager.name.value,
      'http://example.com/subdir1/subdir2/long_file_name.pdf',
      'lm name correct',
    );
    assert.strictEqual(
      page.details.learningMaterials.manager.author,
      'Jennifer Johnson',
      'lm author correct',
    );
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>1 lm description</p>',
      'lm description is correct',
    );
    assert.ok(page.details.learningMaterials.manager.hasFile, 'lm has a file');
    assert.ok(
      page.details.learningMaterials.manager.hasMarkedAccessibleToggle,
      'lm has an a11y toggle',
    );
    assert.ok(
      page.details.learningMaterials.manager.markedAccessibleToggleYes,
      'lm a11y toggle is set to yes',
    );
    assert.notOk(
      page.details.learningMaterials.manager.markedAccessibleToggleNo,
      'lm a11y toggle is not set to no',
    );
    assert.notOk(page.details.learningMaterials.manager.hasLink, 'lm does not have link');
    assert.notOk(page.details.learningMaterials.manager.hasCitation, 'lm does not have citation');
  });

  test('toggling accessibility file learning material', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(
      page.details.learningMaterials.materials.items.length,
      4,
      'course lm count correct',
    );
    await page.details.learningMaterials.materials.items[0].details();

    await takeScreenshot(assert, 'lm a11y check pre-toggle-on');

    assert.ok(
      page.details.learningMaterials.manager.hasMarkedAccessibleToggle,
      'lm has an a11y toggle',
    );
    assert.notOk(
      page.details.learningMaterials.manager.markedAccessibleToggleYes,
      'lm a11y toggle is not set to yes',
    );
    assert.ok(
      page.details.learningMaterials.manager.markedAccessibleToggleNo,
      'lm a11y toggle is set to no',
    );

    await page.details.learningMaterials.manager.markedAccessibleToggle();
    await page.details.learningMaterials.manager.save();

    await page.details.learningMaterials.materials.items[0].details();

    await takeScreenshot(assert, 'lm a11y check post-toggle-on');

    assert.ok(
      page.details.learningMaterials.manager.hasMarkedAccessibleToggle,
      'lm has an a11y toggle',
    );
    assert.ok(
      page.details.learningMaterials.manager.markedAccessibleToggleYes,
      'lm a11y toggle is set to yes',
    );
    assert.notOk(
      page.details.learningMaterials.manager.markedAccessibleToggleNo,
      'lm a11y toggle is not set to no',
    );
  });

  test('view url file learning material details', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[1].details();

    await takeScreenshot(assert);

    assert.strictEqual(
      page.details.learningMaterials.manager.name.value,
      'http://example.com/subdir1/subdir2/long_file_name.pdf',
    );
    assert.strictEqual(page.details.learningMaterials.manager.author, 'Jennifer Johnson');
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>1 lm description</p>',
    );
    assert.strictEqual(page.details.learningMaterials.manager.uploadDate, '03/14/2011');
    assert.ok(page.details.learningMaterials.manager.hasFile);
    assert.strictEqual(page.details.learningMaterials.manager.downloadText, 'filename');
    assert.strictEqual(
      page.details.learningMaterials.manager.downloadUrl,
      'http://example.com/subdir1/subdir2/long_file_name.pdf',
    );
    assert.notOk(page.details.learningMaterials.manager.hasLink);
    assert.notOk(page.details.learningMaterials.manager.hasCitation);
  });

  test('view link learning material details', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[2].details();

    await takeScreenshot(assert);

    assert.strictEqual(page.details.learningMaterials.manager.name.value, 'learning material 2');
    assert.strictEqual(page.details.learningMaterials.manager.author, 'Hunter Pence');
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>2 lm description</p>',
    );
    assert.strictEqual(
      page.details.learningMaterials.manager.uploadDate,
      this.intl.formatDate(today.toJSDate(), {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    );
    assert.ok(page.details.learningMaterials.manager.hasLink);
    assert.strictEqual(page.details.learningMaterials.manager.link, 'www.example.com');

    assert.notOk(page.details.learningMaterials.manager.hasCopyrightPermission);
    assert.notOk(page.details.learningMaterials.manager.hasCopyrightRationale);
    assert.notOk(page.details.learningMaterials.manager.hasFile);
    assert.notOk(page.details.learningMaterials.manager.hasCitation);
  });

  test('view citation learning material details', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[3].details();

    await takeScreenshot(assert);

    assert.strictEqual(page.details.learningMaterials.manager.name.value, 'learning material 3');
    assert.strictEqual(page.details.learningMaterials.manager.author, 'Willie Mays');
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>3 lm description</p>',
    );
    assert.strictEqual(page.details.learningMaterials.manager.uploadDate, '12/12/2016');
    assert.ok(page.details.learningMaterials.manager.hasCitation);
    assert.strictEqual(page.details.learningMaterials.manager.citation, 'a citation');

    assert.notOk(page.details.learningMaterials.manager.hasCopyrightPermission);
    assert.notOk(page.details.learningMaterials.manager.hasCopyrightRationale);
    assert.notOk(page.details.learningMaterials.manager.hasFile);
    assert.notOk(page.details.learningMaterials.manager.hasLink);
  });

  test('edit learning material', async function (assert) {
    const newNote = 'text text. Woo hoo!';
    const newDescription = 'high altitude training';

    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[0].details();

    await takeScreenshot(assert, 'lm pre-edit');

    await page.details.learningMaterials.manager.required();
    await page.details.learningMaterials.manager.publicNotes();
    await page.details.learningMaterials.manager.status(3);
    await page.details.learningMaterials.manager.notes.update(newNote);
    await page.details.learningMaterials.manager.description.update(newDescription);

    await page.details.learningMaterials.manager.save();

    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].title,
      'learning material 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.strictEqual(page.details.learningMaterials.materials.items[0].required.text, 'Yes');
    assert.notOk(page.details.learningMaterials.materials.items[0].isNotePublic);
    assert.strictEqual(page.details.learningMaterials.materials.items[0].notes.text, 'Yes');
    assert.strictEqual(page.details.learningMaterials.materials.items[0].status.text, 'status 2');

    await page.details.learningMaterials.materials.items[0].details();

    await takeScreenshot(assert, 'lm post-edit');

    assert.strictEqual(
      await page.details.learningMaterials.manager.notes.value(),
      `<p>${newNote}</p>`,
    );
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      `<p>${newDescription}</p>`,
    );

    assert.strictEqual(page.details.learningMaterials.manager.statusValue, '3');
  });

  test('change from required to not required #1249', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[2].details();
    await page.details.learningMaterials.manager.required();

    await page.details.learningMaterials.manager.save();

    assert.strictEqual(
      page.details.learningMaterials.materials.items[2].title,
      'learning material 2',
    );
    assert.strictEqual(page.details.learningMaterials.materials.items[2].required.text, 'No');
  });

  test('cancel editing learning material', async function (assert) {
    const newNote = 'text text. Woo hoo!';
    const newDescription = 'the sun is shining.';

    await this.server.create('school-config', {
      school: this.school,
      name: 'showMeSH',
      value: 'true',
    });
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[0].details();
    await page.details.learningMaterials.manager.required();
    await page.details.learningMaterials.manager.publicNotes();
    await page.details.learningMaterials.manager.status(3);
    await page.details.learningMaterials.manager.notes.update(newNote);
    await page.details.learningMaterials.manager.description.update(newDescription);

    await page.details.learningMaterials.manager.cancel();

    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].title,
      'learning material 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.strictEqual(page.details.learningMaterials.materials.items[0].required.text, 'No');
    assert.strictEqual(page.details.learningMaterials.materials.items[0].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[0].isNotePublic);
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].mesh.text,
      'descriptor 1 descriptor 2',
    );
    assert.strictEqual(page.details.learningMaterials.materials.items[0].status.text, 'status 0');

    await page.details.learningMaterials.materials.items[0].details();
    assert.strictEqual(await page.details.learningMaterials.manager.notes.value(), '');
    assert.strictEqual(page.details.learningMaterials.manager.statusValue, '1');
    assert.strictEqual(
      await page.details.learningMaterials.manager.description.editorValue(),
      '<p>0 lm description</p>',
    );
  });

  test('manage MeSH terms', async function (assert) {
    await this.server.create('school-config', {
      school: this.school,
      name: 'showMeSH',
      value: 'true',
    });
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[0].details();
    assert.strictEqual(page.details.learningMaterials.manager.meshManager.selectedTerms.length, 2);
    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[0].title,
      'descriptor 1',
    );
    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[1].title,
      'descriptor 2',
    );
    await page.details.learningMaterials.manager.meshManager.search.set('descriptor');

    await takeScreenshot(assert, 'lm search mesh');

    assert.strictEqual(page.details.learningMaterials.manager.meshManager.searchResults.length, 6);
    for (let i = 0; i < 6; i++) {
      assert.strictEqual(
        page.details.learningMaterials.manager.meshManager.searchResults[i].title,
        `descriptor ${i}`,
      );
    }
    assert.notOk(page.details.learningMaterials.manager.meshManager.searchResults[0].isDisabled);
    assert.ok(page.details.learningMaterials.manager.meshManager.searchResults[1].isDisabled);
    assert.ok(page.details.learningMaterials.manager.meshManager.searchResults[2].isDisabled);
    assert.notOk(page.details.learningMaterials.manager.meshManager.searchResults[3].isDisabled);
    assert.notOk(page.details.learningMaterials.manager.meshManager.searchResults[4].isDisabled);
    assert.notOk(page.details.learningMaterials.manager.meshManager.searchResults[5].isDisabled);
    await page.details.learningMaterials.manager.meshManager.searchResults[0].add();

    await takeScreenshot(assert, 'lm search post-add mesh term');

    assert.ok(page.details.learningMaterials.manager.meshManager.searchResults[0].isDisabled);
    assert.strictEqual(page.details.learningMaterials.manager.meshManager.selectedTerms.length, 3);
    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[0].title,
      'descriptor 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[1].title,
      'descriptor 1',
    );
    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[2].title,
      'descriptor 2',
    );
  });

  test('save MeSH terms', async function (assert) {
    await this.server.create('school-config', {
      school: this.school,
      name: 'showMeSH',
      value: 'true',
    });
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[0].details();
    assert.strictEqual(page.details.learningMaterials.manager.meshManager.selectedTerms.length, 2);
    await page.details.learningMaterials.manager.meshManager.selectedTerms[0].remove();
    await page.details.learningMaterials.manager.meshManager.search.set('descriptor');
    await page.details.learningMaterials.manager.meshManager.searchResults[0].add();

    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[0].title,
      'descriptor 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[1].title,
      'descriptor 2',
    );

    await page.details.learningMaterials.manager.save();
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].mesh.text,
      'descriptor 0 descriptor 2',
    );
  });

  test('cancel MeSH term changes', async function (assert) {
    await this.server.create('school-config', {
      school: this.school,
      name: 'showMeSH',
      value: 'true',
    });
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[0].details();
    assert.strictEqual(page.details.learningMaterials.manager.meshManager.selectedTerms.length, 2);
    await page.details.learningMaterials.manager.meshManager.selectedTerms[0].remove();
    await page.details.learningMaterials.manager.meshManager.search.set('descriptor');
    await page.details.learningMaterials.manager.meshManager.searchResults[0].add();

    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[0].title,
      'descriptor 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.manager.meshManager.selectedTerms[1].title,
      'descriptor 2',
    );

    await page.details.learningMaterials.manager.cancel();
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].mesh.text,
      'descriptor 1 descriptor 2',
    );
  });

  test('find and add learning material', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.search.search.set('doc');
    assert.strictEqual(page.details.learningMaterials.search.searchResults.length, 1);

    assert.strictEqual(
      page.details.learningMaterials.search.searchResults[0].title,
      'Letter to Doc Brown',
    );
    assert.ok(page.details.learningMaterials.search.searchResults[0].hasFileIcon);
    assert.strictEqual(page.details.learningMaterials.search.searchResults[0].properties.length, 3);
    assert.strictEqual(
      page.details.learningMaterials.search.searchResults[0].properties[0].value,
      'Owner: 0 guy M. Mc0son',
    );
    assert.strictEqual(
      page.details.learningMaterials.search.searchResults[0].properties[1].value,
      'Content Author: ' + 'Marty McFly',
    );
    assert.strictEqual(
      page.details.learningMaterials.search.searchResults[0].properties[2].value,
      'Upload date: 03/03/2016',
    );
    await page.details.learningMaterials.search.searchResults[0].add();
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 5);
  });

  test('add timed release start date', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.notOk(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    await page.details.learningMaterials.manager.addStartDate();

    const newDate = DateTime.fromObject({ hour: 10, minute: 10 }).plus({ days: 1, month: 1 });
    await page.details.learningMaterials.manager.startDate.datePicker.set(newDate.toJSDate());
    await page.details.learningMaterials.manager.startTime.timePicker.hour.select('10');
    await page.details.learningMaterials.manager.startTime.timePicker.minute.select('10');
    await page.details.learningMaterials.manager.startTime.timePicker.ampm.select('AM');

    await takeScreenshot(assert);

    await page.details.learningMaterials.manager.save();
    assert.ok(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    const formattedNewDate = this.intl.formatDate(newDate.toJSDate(), {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    assert.strictEqual(
      page.details.learningMaterials.manager.timedReleaseSummary,
      `(Available: ${formattedNewDate})`,
    );
  });

  test('add timed release start and end date', async function (assert) {
    const newStartDate = DateTime.fromObject({ hour: 10, minute: 10 }).plus({
      days: 1,
      month: 1,
    });
    const newEndDate = newStartDate.plus({ minutes: 1 });

    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.notOk(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    await page.details.learningMaterials.manager.addStartDate();

    await page.details.learningMaterials.manager.startDate.datePicker.set(newStartDate.toJSDate());
    await page.details.learningMaterials.manager.startTime.timePicker.hour.select('10');
    await page.details.learningMaterials.manager.startTime.timePicker.minute.select('10');
    await page.details.learningMaterials.manager.startTime.timePicker.ampm.select('AM');

    await takeScreenshot(assert);

    await page.details.learningMaterials.manager.addEndDate();
    await page.details.learningMaterials.manager.endDate.datePicker.set(newEndDate.toJSDate());
    await page.details.learningMaterials.manager.endTime.timePicker.hour.select('10');
    await page.details.learningMaterials.manager.endTime.timePicker.minute.select('11');
    await page.details.learningMaterials.manager.endTime.timePicker.ampm.select('AM');

    await page.details.learningMaterials.manager.save();
    assert.ok(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    const formattedStartDate = this.intl.formatDate(newStartDate.toJSDate(), {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const formattedEndDate = this.intl.formatDate(newEndDate.toJSDate(), {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    assert.strictEqual(
      page.details.learningMaterials.manager.timedReleaseSummary,
      `(Available: ${formattedStartDate} until ${formattedEndDate})`,
    );
  });

  test('add timed release end date', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.notOk(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    await page.details.learningMaterials.manager.addEndDate();

    const newDate = DateTime.fromObject({ hour: 10, minute: 10 }).plus({ days: 1, month: 1 });
    await page.details.learningMaterials.manager.endDate.datePicker.set(newDate.toJSDate());
    await page.details.learningMaterials.manager.endTime.timePicker.hour.select('10');
    await page.details.learningMaterials.manager.endTime.timePicker.minute.select('10');
    await page.details.learningMaterials.manager.endTime.timePicker.ampm.select('AM');

    await takeScreenshot(assert);

    await page.details.learningMaterials.manager.save();
    assert.ok(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    const formattedNewDate = this.intl.formatDate(newDate.toJSDate(), {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    assert.strictEqual(
      page.details.learningMaterials.manager.timedReleaseSummary,
      `(Available until ${formattedNewDate})`,
    );
  });

  test('end date is after start date', async function (assert) {
    const newDate = DateTime.fromObject({ hour: 10, minute: 10 }).plus({ days: 1, month: 1 });

    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.notOk(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    assert.notOk(page.details.learningMaterials.manager.hasEndDateValidationError);
    await page.details.learningMaterials.manager.addStartDate();

    await page.details.learningMaterials.manager.startDate.datePicker.set(newDate.toJSDate());
    await page.details.learningMaterials.manager.startTime.timePicker.hour.select('10');
    await page.details.learningMaterials.manager.startTime.timePicker.minute.select('10');
    await page.details.learningMaterials.manager.startTime.timePicker.ampm.select('AM');

    await page.details.learningMaterials.manager.addEndDate();
    await page.details.learningMaterials.manager.endDate.datePicker.set(newDate.toJSDate());
    await page.details.learningMaterials.manager.endTime.timePicker.hour.select('10');
    await page.details.learningMaterials.manager.endTime.timePicker.minute.select('10');
    await page.details.learningMaterials.manager.endTime.timePicker.ampm.select('AM');
    await page.details.learningMaterials.manager.save();

    assert.ok(page.details.learningMaterials.manager.hasEndDateValidationError);
    const formattedDate = this.intl.formatDate(newDate.toJSDate(), {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    assert.strictEqual(
      page.details.learningMaterials.manager.timedReleaseSummary,
      `(Available: ${formattedDate} until ${formattedDate})`,
    );
  });

  test('edit learning material with no other links #3617', async function (assert) {
    const newTitle = 'text text. Woo hoo!';

    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 4);
    await page.details.learningMaterials.materials.items[0].details();
    assert.ok(page.details.learningMaterials.manager.name.isPresent);
    await page.details.learningMaterials.manager.name.fillIn(newTitle);

    await page.details.learningMaterials.manager.save();

    assert.strictEqual(page.details.learningMaterials.materials.items[0].title, newTitle);

    await page.details.learningMaterials.materials.items[0].details();
    assert.strictEqual(page.details.learningMaterials.manager.name.value, newTitle);
  });

  test('title too short', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.notOk(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    assert.notOk(page.details.learningMaterials.manager.hasTitleValidationError);
    await page.details.learningMaterials.manager.name.fillIn('a');
    await page.details.learningMaterials.manager.save();
    assert.ok(page.details.learningMaterials.manager.hasTitleValidationError);
  });

  test('title too long', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    assert.notOk(page.details.learningMaterials.materials.items[0].isTimedRelease);
    await page.details.learningMaterials.materials.items[0].details();
    assert.notOk(page.details.learningMaterials.manager.hasTitleValidationError);
    await page.details.learningMaterials.manager.name.fillIn('0123456789'.repeat(13));
    await page.details.learningMaterials.manager.save();
    assert.ok(page.details.learningMaterials.manager.hasTitleValidationError);
  });

  test('missing copyright info #1204', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });
    await page.details.learningMaterials.createNew();
    await page.details.learningMaterials.pickNew('File');

    assert.notOk(
      page.details.learningMaterials.newLearningMaterial.copyrightPermission.errorMessage.isPresent,
    );
    await page.details.learningMaterials.newLearningMaterial.save();
    assert.strictEqual(
      page.details.learningMaterials.newLearningMaterial.copyrightPermission.errorMessage.text,
      'Agreement or alternate rationale is required for upload',
    );
    await page.details.learningMaterials.newLearningMaterial.copyrightPermission.toggle();
    assert.notOk(
      page.details.learningMaterials.newLearningMaterial.copyrightPermission.errorMessage.isPresent,
    );
    await page.details.learningMaterials.newLearningMaterial.copyrightPermission.toggle();
    assert.strictEqual(
      page.details.learningMaterials.newLearningMaterial.copyrightPermission.errorMessage.text,
      'Agreement or alternate rationale is required for upload',
    );
    await page.details.learningMaterials.newLearningMaterial.copyrightRationale.set('mine!');
    assert.notOk(
      page.details.learningMaterials.newLearningMaterial.copyrightPermission.errorMessage.isPresent,
    );
  });

  test('list double linked learning materials', async function (assert) {
    const session = await this.server.create('session', {
      course: this.course,
      sessionType: this.sessionType,
    });
    await this.server.create('session-learning-material', {
      learningMaterial: this.material1,
      session,
      required: false,
      position: 0,
    });

    await page.visit({ courseId: this.course.id, sessionId: session.id });
    assert.strictEqual(currentRouteName(), 'session.index');

    assert.strictEqual(page.details.learningMaterials.materials.items.length, 1);

    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].title,
      'learning material 0',
    );
    assert.strictEqual(
      page.details.learningMaterials.materials.items[0].userNameInfo.fullName,
      '0 guy M. Mc0son',
    );
    assert.notOk(page.details.learningMaterials.materials.items[0].userNameInfo.hasAdditionalInfo);
    assert.strictEqual(page.details.learningMaterials.materials.items[0].required.text, 'No');
    assert.strictEqual(page.details.learningMaterials.materials.items[0].notes.text, 'No');
    assert.notOk(page.details.learningMaterials.materials.items[0].isNotePublic);
    assert.strictEqual(page.details.learningMaterials.materials.items[0].status.text, 'status 0');
  });

  test('view double linked learning material details', async function (assert) {
    const session = await this.server.create('session', {
      course: this.course,
      sessionType: this.sessionType,
    });
    await this.server.create('session-learning-material', {
      learningMaterial: this.material1,
      session,
      required: false,
      position: 0,
    });
    await page.visit({ courseId: this.course.id, sessionId: session.id });
    assert.strictEqual(page.details.learningMaterials.materials.items.length, 1);
    await page.details.learningMaterials.materials.items[0].details();

    assert.strictEqual(page.details.learningMaterials.manager.nameValue, 'learning material 0');
    assert.notOk(page.details.learningMaterials.manager.name.isPresent);
    assert.strictEqual(page.details.learningMaterials.manager.author, 'Jennifer Johnson');
    assert.strictEqual(
      page.details.learningMaterials.manager.description.value,
      '0 lm description',
    );
    assert.ok(page.details.learningMaterials.manager.hasFile);
    assert.ok(page.details.learningMaterials.manager.hasCopyrightPermission);
    assert.strictEqual(page.details.learningMaterials.manager.copyrightPermission, 'Yes');
    assert.notOk(page.details.learningMaterials.manager.hasCopyrightRationale);
    assert.notOk(page.details.learningMaterials.manager.hasLink);
    assert.notOk(page.details.learningMaterials.manager.hasCitation);
  });
});
